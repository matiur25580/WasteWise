import {describe,it,expect} from "vitest";
import request from "supertest";
import {app} from "./app.js";
import {canTransitionManifest} from "./operations.js";

describe("WasteWise API foundation",()=>{
  it("exposes liveness",async()=>{const r=await request(app).get("/health/live");expect(r.status).toBe(200);expect(r.body).toEqual({status:"ok"});});
  it("describes only implemented capabilities",async()=>{const r=await request(app).get("/api/v1/platform");expect(r.status).toBe(200);expect(r.body.integrations).toEqual([]);});
  it("returns a stable not-found response",async()=>{const r=await request(app).get("/missing");expect(r.status).toBe(404);expect(r.body.error.code).toBe("NOT_FOUND");});
});

describe("WasteWise manifest lifecycle",()=>{
  it("allows only forward manifest transitions",()=>{expect(canTransitionManifest("draft","issued")).toBe(true);expect(canTransitionManifest("draft","void")).toBe(true);expect(canTransitionManifest("issued","acknowledged")).toBe(true);expect(canTransitionManifest("issued","void")).toBe(true);expect(canTransitionManifest("acknowledged","closed")).toBe(true);expect(canTransitionManifest("closed","void")).toBe(false);expect(canTransitionManifest("void","issued")).toBe(false);expect(canTransitionManifest("draft","closed")).toBe(false);});
});

describe("WasteWise protected API access control",()=>{
  it.each([
    ["GET","/api/v1/me"],
    ["GET","/api/v1/facilities"],["POST","/api/v1/facilities"],
    ["GET","/api/v1/materials"],["POST","/api/v1/materials"],
    ["GET","/api/v1/collections"],["POST","/api/v1/collections"],["PATCH","/api/v1/collections/000000000000000000000001/status"],
    ["GET","/api/v1/transfers"],["POST","/api/v1/transfers"],["PATCH","/api/v1/transfers/000000000000000000000001/status"],
    ["POST","/api/v1/transfers/000000000000000000000001/evidence"],["POST","/api/v1/transfers/000000000000000000000001/outcomes"],
    ["GET","/api/v1/analytics/overview"],
    ["POST","/api/v1/transfers/000000000000000000000001/manifests"],
    ["GET","/api/v1/manifests"],["GET","/api/v1/manifests/000000000000000000000001"],
    ["PATCH","/api/v1/manifests/000000000000000000000001/issue"],
    ["PATCH","/api/v1/manifests/000000000000000000000001/acknowledge"],
    ["PATCH","/api/v1/manifests/000000000000000000000001/close"],
    ["PATCH","/api/v1/manifests/000000000000000000000001/void"],
    ["GET","/api/v1/audit"]
  ])("rejects unauthenticated %s %s",async(method,path)=>{
    const r=await request(app)[method.toLowerCase() as "get"|"post"|"patch"](path).send({});
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHENTICATED");
  });
  it("rejects malformed bearer tokens",async()=>{
    const r=await request(app).get("/api/v1/materials").set("Authorization","Bearer invalid-token");
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHENTICATED");
  });
});
