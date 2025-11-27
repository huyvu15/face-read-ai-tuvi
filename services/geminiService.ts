import { BiometricAnalysis } from "../types";
import { env } from "process";


export interface ScanResponse {
  analysis: BiometricAnalysis;
  s3Url: string;
  recordId: string;
}

const resolveApiBase = () => {
  const configured = import.meta.env.VITE_API_BASE?.trim();
  if (configured) return configured;

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    const protocol = window.location.protocol || "http:";
    if (host === "localhost" || host === "127.0.0.1") {
      return `${protocol}//${host}:5050`;
    }
    return `${protocol}//${host}`;
  }

  return "http://localhost:5050";
};

const API_BASE = resolveApiBase();

export const analyzeFace = async (base64Image: string): Promise<ScanResponse> => {
  const response = await fetch(`${API_BASE}/api/scan`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ image: base64Image }),
  });

  if (!response.ok) {
    let detail: string | undefined;
    try {
      const json = await response.json();
      detail = json?.detail || json?.message;
    } catch {
      detail = await response.text().catch(() => undefined);
    }
    throw new Error(detail || "Không thể phân tích khuôn mặt.");
  }

  return response.json();
};
