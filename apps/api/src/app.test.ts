import {describe,it,expect} from "vitest";
import request from "supertest";
import {app} from "./app.js";
describe("WasteWise API foundation",()=>{it("exposes liveness",async()=>{const r=await request(app).get("/health/live");expect(r.status).toBe(200);expect(r.body).toEqual({status:"ok"});});it("describes only implemented capabilities",async()=>{const r=await request(app).get("/api/v1/platform");expect(r.body.integrations).toEqual([]);});it("returns a stable not-found response",async()=>{const r=await request(app).get("/missing");expect(r.status).toBe(404);expect(r.body.error.code).toBe("NOT_FOUND");});});
