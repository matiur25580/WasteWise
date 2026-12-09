import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "./app.js";

const mongoUri = process.env.MONGODB_URI;
const integration = mongoUri ? describe : describe.skip;

integration("WasteWise MongoDB readiness integration", () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!);
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it("reports ready only after the MongoDB connection is established", async () => {
    const response = await request(app).get("/health/ready");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ready", database: "connected" });
  });

  it("returns 503 after the database connection is closed", async () => {
    await mongoose.disconnect();
    const response = await request(app).get("/health/ready");
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: "not-ready", database: "disconnected" });
  });
});
