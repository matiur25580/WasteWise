import {describe,it,expect} from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import {app,databaseReadiness} from "./app.js";
import {canTransitionManifest, verifyAccessToken} from "./operations.js";
import {createHmac} from "node:crypto";

describe("WasteWise API foundation",()=>{
  it("exposes liveness",async()=>{const r=await request(app).get("/health/live");expect(r.status).toBe(200);expect(r.body).toEqual({status:"ok"});});
  it("maps every MongoDB connection state to an explicit readiness response",()=>{
    expect(databaseReadiness(0)).toEqual({httpStatus:503,body:{status:"not-ready",database:"disconnected"}});
    expect(databaseReadiness(1)).toEqual({httpStatus:200,body:{status:"ready",database:"connected"}});
    expect(databaseReadiness(2)).toEqual({httpStatus:503,body:{status:"not-ready",database:"connecting"}});
    expect(databaseReadiness(3)).toEqual({httpStatus:503,body:{status:"not-ready",database:"disconnecting"}});
  });
  it("returns readiness with a non-success HTTP status until MongoDB is connected",async()=>{
    const r=await request(app).get("/health/ready");
    const expected=databaseReadiness(mongoose.connection.readyState);
    expect(r.status).toBe(expected.httpStatus);
    expect(r.body).toEqual(expected.body);
  });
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

describe("WasteWise access token verification",()=>{
  const signingSecret="test-only-access-token-secret";
  const sign=(claims:object)=>{
    const payload=Buffer.from(JSON.stringify(claims)).toString("base64url");
    return payload+"."+createHmac("sha256",signingSecret).update(payload).digest("base64url");
  };
  it("accepts correctly signed, unexpired tenant claims",()=>{
    const token=sign({sub:"user-1",org:"org-1",exp:Date.now()+60_000});
    expect(verifyAccessToken(token,signingSecret)).toMatchObject({sub:"user-1",org:"org-1"});
  });
  it("rejects extra token segments and non-canonical base64url",()=>{
    const token=sign({sub:"user-1",org:"org-1",exp:Date.now()+60_000});
    expect(verifyAccessToken(token+".extra",signingSecret)).toBeNull();
    expect(verifyAccessToken(token+"=",signingSecret)).toBeNull();
  });
  it("rejects expired and malformed claims",()=>{
    expect(verifyAccessToken(sign({sub:"user-1",org:"org-1",exp:Date.now()-1}),signingSecret)).toBeNull();
    expect(verifyAccessToken(sign({sub:"user-1",exp:Date.now()+60_000}),signingSecret)).toBeNull();
    expect(verifyAccessToken(sign({sub:"user-1",org:"org-1",exp:"tomorrow"}),signingSecret)).toBeNull();
  });
});
