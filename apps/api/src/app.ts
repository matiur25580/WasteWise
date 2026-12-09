import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { env } from "./config.js";
import { logger } from "./logger.js";
import operations from "./operations.js";
export const app=express();

export function databaseReadiness(readyState:number) {
  const database = readyState === 1 ? "connected" : readyState === 2 ? "connecting" : readyState === 3 ? "disconnecting" : "disconnected";
  const ready = readyState === 1;
  return { httpStatus: ready ? 200 : 503, body: { status: ready ? "ready" : "not-ready", database } } as const;
}

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({origin:env.WEB_ORIGIN,credentials:false}));
app.use(express.json({limit:"256kb"}));
app.use((req,res,next)=>{const started=Date.now();res.on("finish",()=>logger.info({method:req.method,path:req.path,statusCode:res.statusCode,durationMs:Date.now()-started},"http request"));next();});
app.get("/health/live",(_req,res)=>res.json({status:"ok"}));
app.get("/health/ready",(_req,res)=>{const readiness=databaseReadiness(mongoose.connection.readyState);res.status(readiness.httpStatus).json(readiness.body);});
app.get("/api/v1/platform",(_req,res)=>res.json({name:"WasteWise",version:"1.0.0",capabilities:["tenant-identity","material-register","facility-registry","collection-scheduling","transfer-traceability","evidence-references","disposition-outcomes","material-flow-analytics","manifest-chain-of-custody"],integrations:[]}));
app.use("/api/v1",operations);
app.use((_req,res)=>res.status(404).json({error:{code:"NOT_FOUND",message:"Resource not found"}}));
app.use((error:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{if(error instanceof ZodError){return res.status(422).json({error:{code:"VALIDATION_ERROR",message:"Request validation failed",issues:error.issues.map(({path,message,code})=>({path,message,code}))}});}logger.error({err:error},"request failed");return res.status(500).json({error:{code:"INTERNAL_ERROR",message:"An unexpected error occurred"}});});
