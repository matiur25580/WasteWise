import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "./app.js";

const mongoUri = process.env.MONGODB_URI;
const integration = mongoUri ? describe : describe.skip;

integration("WasteWise tenant and manifest chain-of-custody integration", () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!);
  });

  beforeEach(async () => {
    await mongoose.connection.dropDatabase();
    await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).createIndexes()));
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  async function register(label: string) {
    const response = await request(app).post("/api/v1/auth/register").send({
      organization: `WasteWise ${label}`,
      name: `Test ${label}`,
      email: `${label.toLowerCase()}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`,
      password: "WasteWise-Integration-Password-42!",
    });
    expect(response.status).toBe(201);
    return response.body as {
      user: { id: string };
      organization: { id: string };
      accessToken: string;
      refreshToken: string;
    };
  }

  async function createFacility(token: string, code: string) {
    const response = await request(app)
      .post("/api/v1/facilities")
      .set("Authorization", `Bearer ${token}`)
      .send({ code, name: `Facility ${code}` });
    expect(response.status).toBe(201);
    return response.body.facility as { _id: string };
  }

  async function createMaterial(token: string, code: string) {
    const response = await request(app)
      .post("/api/v1/materials")
      .set("Authorization", `Bearer ${token}`)
      .send({ code, name: `Material ${code}`, classification: "recyclable", unit: "kg" });
    expect(response.status).toBe(201);
    return response.body.material as { _id: string };
  }

  it("isolates facilities, materials, transfers, manifests and evidence across tenants", async () => {
    const tenantA = await register("TenantA");
    const tenantB = await register("TenantB");
    const facilityA = await createFacility(tenantA.accessToken, "SHARED-01");
    const materialA = await createMaterial(tenantA.accessToken, "SHARED-01");

    const tenantBFacilities = await request(app)
      .get("/api/v1/facilities")
      .set("Authorization", `Bearer ${tenantB.accessToken}`);
    const tenantBMaterials = await request(app)
      .get("/api/v1/materials")
      .set("Authorization", `Bearer ${tenantB.accessToken}`);
    expect(tenantBFacilities.body.items).toHaveLength(0);
    expect(tenantBMaterials.body.items).toHaveLength(0);

    const collection = await request(app)
      .post("/api/v1/collections")
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({
        facilityId: facilityA._id,
        materialId: materialA._id,
        providerName: "Integration Hauler",
        scheduledAt: new Date(Date.now() + 60 * 60_000).toISOString(),
        unit: "kg",
      });
    expect(collection.status).toBe(201);

    const confirmed = await request(app)
      .patch(`/api/v1/collections/${collection.body.collection._id}/status`)
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({ status: "confirmed" });
    expect(confirmed.status).toBe(200);

    const transfer = await request(app)
      .post("/api/v1/transfers")
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({
        collectionId: collection.body.collection._id,
        quantity: 125,
        unit: "kg",
        carrierName: "Integration Hauler",
        reference: "TRANSFER-INT-001",
      });
    expect(transfer.status).toBe(201);
    const transferId = transfer.body.transfer._id;

    const manifest = await request(app)
      .post(`/api/v1/transfers/${transferId}/manifests`)
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({
        manifestCode: "MANIFEST-INT-001",
        jurisdiction: "Test jurisdiction",
        wasteDescription: "Sorted recyclable material",
        hazardous: false,
        generatorName: "Generator Company",
        carrierName: "Integration Hauler",
        receivingFacility: "Recovery Facility",
        plannedPickupAt: new Date(Date.now() + 2 * 60 * 60_000).toISOString(),
      });
    expect(manifest.status).toBe(201);
    const manifestId = manifest.body.manifest._id;

    const manifestEvidence = await request(app)
      .post(`/api/v1/transfers/${transferId}/evidence`)
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({
        kind: "manifest",
        fileName: "manifest.pdf",
        mediaType: "application/pdf",
        storageKey: "evidence/manifest-int-001",
      });
    expect(manifestEvidence.status).toBe(201);

    const weighbridgeEvidence = await request(app)
      .post(`/api/v1/transfers/${transferId}/evidence`)
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({
        kind: "weighbridge_ticket",
        fileName: "weighbridge.pdf",
        mediaType: "application/pdf",
        storageKey: "evidence/weighbridge-int-001",
      });
    expect(weighbridgeEvidence.status).toBe(201);

    const foreignManifest = await request(app)
      .get(`/api/v1/manifests/${manifestId}`)
      .set("Authorization", `Bearer ${tenantB.accessToken}`);
    expect(foreignManifest.status).toBe(404);

    const foreignEvidence = await request(app)
      .post(`/api/v1/transfers/${transferId}/evidence`)
      .set("Authorization", `Bearer ${tenantB.accessToken}`)
      .send({ kind: "manifest", fileName: "foreign.pdf", mediaType: "application/pdf", storageKey: "evidence/foreign" });
    expect(foreignEvidence.status).toBe(404);

    const issue = await request(app)
      .patch(`/api/v1/manifests/${manifestId}/issue`)
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({
        generatorAttestation: { name: "Generator Company", role: "Generator", attestedAt: new Date().toISOString() },
        evidenceIds: [manifestEvidence.body.evidence._id],
      });
    expect(issue.status).toBe(200);
    expect(issue.body.manifest.status).toBe("issued");

    const acknowledge = await request(app)
      .patch(`/api/v1/manifests/${manifestId}/acknowledge`)
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({
        carrierAttestation: { name: "Integration Hauler", role: "Carrier", attestedAt: new Date().toISOString() },
      });
    expect(acknowledge.status).toBe(200);
    expect(acknowledge.body.manifest.status).toBe("acknowledged");

    for (const status of ["picked_up", "received"]) {
      const update = await request(app)
        .patch(`/api/v1/transfers/${transferId}/status`)
        .set("Authorization", `Bearer ${tenantA.accessToken}`)
        .send({ status });
      expect(update.status).toBe(200);
    }

    const close = await request(app)
      .patch(`/api/v1/manifests/${manifestId}/close`)
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({
        receiverAttestation: { name: "Recovery Facility", role: "Receiver", attestedAt: new Date().toISOString() },
        actualQuantity: 123,
        actualUnit: "kg",
        receivedAt: new Date().toISOString(),
        evidenceIds: [manifestEvidence.body.evidence._id, weighbridgeEvidence.body.evidence._id],
      });
    expect(close.status).toBe(200);
    expect(close.body.manifest.status).toBe("closed");

    const audit = await mongoose.model("WWAudit").find({ organizationId: tenantA.organization.id }).lean();
    expect(audit.some((event: any) => event.action === "manifest.closed")).toBe(true);
  });

  it("enforces concurrent refresh rotation, replay rejection and membership revocation", async () => {
    const tenant = await register("Session");
    const attempts = await Promise.all([
      request(app).post("/api/v1/auth/refresh").send({ refreshToken: tenant.refreshToken }),
      request(app).post("/api/v1/auth/refresh").send({ refreshToken: tenant.refreshToken }),
    ]);
    expect(attempts.map((response) => response.status).sort()).toEqual([200, 401]);
    const rotated = attempts.find((response) => response.status === 200)!;

    const logout = await request(app)
      .post("/api/v1/auth/logout")
      .send({ refreshToken: rotated.body.refreshToken });
    expect(logout.status).toBe(204);

    const replay = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: rotated.body.refreshToken });
    expect(replay.status).toBe(401);

    await mongoose.model("WWMembership").deleteOne({
      userId: new mongoose.Types.ObjectId(tenant.user.id),
      organizationId: new mongoose.Types.ObjectId(tenant.organization.id),
    });
    const revoked = await request(app)
      .get("/api/v1/facilities")
      .set("Authorization", `Bearer ${tenant.accessToken}`);
    expect(revoked.status).toBe(403);
    expect(revoked.body.error.code).toBe("FORBIDDEN");
  });

  it("rejects hazardous manifests without a regulatory reference", async () => {
    const tenant = await register("Hazard");
    const facility = await createFacility(tenant.accessToken, "HAZ-01");
    const material = await createMaterial(tenant.accessToken, "HAZ-MAT-01");
    const collection = await request(app)
      .post("/api/v1/collections")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({
        facilityId: facility._id,
        materialId: material._id,
        providerName: "Hazard Hauler",
        scheduledAt: new Date(Date.now() + 60 * 60_000).toISOString(),
        unit: "kg",
      });
    expect(collection.status).toBe(201);
    await request(app)
      .patch(`/api/v1/collections/${collection.body.collection._id}/status`)
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ status: "confirmed" });
    const transfer = await request(app)
      .post("/api/v1/transfers")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ collectionId: collection.body.collection._id, quantity: 10, unit: "kg", reference: "HAZ-TRANSFER-01" });
    expect(transfer.status).toBe(201);
    const response = await request(app)
      .post(`/api/v1/transfers/${transfer.body.transfer._id}/manifests`)
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({
        manifestCode: "HAZ-MANIFEST-01",
        jurisdiction: "Test jurisdiction",
        wasteDescription: "Hazardous test material",
        hazardous: true,
        generatorName: "Generator",
        carrierName: "Carrier",
        receivingFacility: "Receiver",
        plannedPickupAt: new Date(Date.now() + 2 * 60 * 60_000).toISOString(),
      });
    expect(response.status).toBe(422);
  });

  it("rejects expired refresh sessions before MongoDB TTL cleanup", async () => {
    const tenant = await register("ExpiredSession");
    await mongoose.model("WWSession").updateOne(
      { userId: new mongoose.Types.ObjectId(tenant.user.id) },
      { $set: { expiresAt: new Date(Date.now() - 1_000) } },
    );

    const expired = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: tenant.refreshToken });

    expect(expired.status).toBe(401);
    expect(expired.body.error.code).toBe("INVALID_REFRESH_TOKEN");
  });

  it("enforces the latest membership role for already-issued access tokens", async () => {
    const tenant = await register("RoleChange");
    await mongoose.model("WWMembership").updateOne(
      {
        userId: new mongoose.Types.ObjectId(tenant.user.id),
        organizationId: new mongoose.Types.ObjectId(tenant.organization.id),
      },
      { $set: { role: "viewer" } },
    );

    const write = await request(app)
      .post("/api/v1/facilities")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ code: "ROLE-CHANGE", name: "Must remain protected" });

    expect(write.status).toBe(403);
    expect(write.body.error.code).toBe("FORBIDDEN");
  });
});
