import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "./app.js";

const mongoUri = process.env.MONGODB_URI;
const integration = mongoUri ? describe : describe.skip;

integration("WasteWise authorization and tenant-reference integration", () => {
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
      organization: `Authorization ${label}`,
      name: `Test ${label}`,
      email: `${label.toLowerCase()}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`,
      password: "WasteWise-Authorization-Password-42!",
    });
    expect(response.status).toBe(201);
    return response.body as {
      user: { id: string };
      organization: { id: string };
      accessToken: string;
    };
  }

  async function setRole(account: Awaited<ReturnType<typeof register>>, role: "owner" | "admin" | "operator" | "viewer") {
    const result = await mongoose.model("WWMembership").updateOne(
      {
        userId: new mongoose.Types.ObjectId(account.user.id),
        organizationId: new mongoose.Types.ObjectId(account.organization.id),
      },
      { $set: { role } },
    );
    expect(result.matchedCount).toBe(1);
  }

  it.each([
    ["viewer", 403, 403],
    ["operator", 201, 403],
    ["admin", 201, 200],
    ["owner", 201, 200],
  ] as const)("enforces the %s role for writes and audit access", async (role, writeStatus, auditStatus) => {
    const account = await register(role);
    await setRole(account, role);

    const read = await request(app)
      .get("/api/v1/facilities")
      .set("Authorization", `Bearer ${account.accessToken}`);
    expect(read.status).toBe(200);

    const write = await request(app)
      .post("/api/v1/facilities")
      .set("Authorization", `Bearer ${account.accessToken}`)
      .send({ code: `SITE-${role.toUpperCase()}`, name: `Site ${role}` });
    expect(write.status).toBe(writeStatus);

    const audit = await request(app)
      .get("/api/v1/audit")
      .set("Authorization", `Bearer ${account.accessToken}`);
    expect(audit.status).toBe(auditStatus);
    if (auditStatus === 403) expect(audit.body.error.code).toBe("FORBIDDEN");
  });

  it("rejects collection references owned by another organization", async () => {
    const tenantA = await register("TenantA");
    const tenantB = await register("TenantB");

    const facility = await request(app)
      .post("/api/v1/facilities")
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({ code: "TENANT-A-SITE", name: "Tenant A Facility" });
    expect(facility.status).toBe(201);

    const material = await request(app)
      .post("/api/v1/materials")
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .send({ code: "TENANT-A-MATERIAL", name: "Tenant A Material", classification: "recyclable", unit: "kg" });
    expect(material.status).toBe(201);

    const attempt = await request(app)
      .post("/api/v1/collections")
      .set("Authorization", `Bearer ${tenantB.accessToken}`)
      .send({
        facilityId: facility.body.facility._id,
        materialId: material.body.material._id,
        providerName: "Untrusted Cross-Tenant Carrier",
        scheduledAt: new Date(Date.now() + 60 * 60_000).toISOString(),
        unit: "kg",
      });

    expect(attempt.status).toBe(404);
    expect(attempt.body.error.code).toBe("RESOURCE_NOT_FOUND");

    const tenantBCollections = await request(app)
      .get("/api/v1/collections")
      .set("Authorization", `Bearer ${tenantB.accessToken}`);
    expect(tenantBCollections.status).toBe(200);
    expect(tenantBCollections.body.items).toHaveLength(0);
  });
});
