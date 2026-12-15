"use client";
import { useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LiveCameraCapture({ onUploaded }: { onUploaded: (url: string) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function startCamera() {
    setStatus("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch {
      setStatus("Camera permission denied. Live camera is required to verify handmade crafts.");
    }
  }

  function stopCamera() {
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
  }

  async function capturePhoto() {
    if (!videoRef.current) return;
    setBusy(true);
    setStatus("Uploading live photo...");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 720;
      canvas.height = videoRef.current.videoHeight || 720;
      canvas.getContext("2d")?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      const blob: Blob = await new Promise((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Capture failed"))), "image/webp", 0.85)
      );

      const fileName = `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.webp`;
      const { error } = await supabase.storage.from("craft-media").upload(fileName, blob, {
        contentType: "image/webp",
      });
      if (error) throw error;

      const { data } = supabase.storage.from("craft-media").getPublicUrl(fileName);
      onUploaded(data.publicUrl);
      setStatus("✓ Live photo captured!");
      stopCamera();
    } catch (err: any) {
      setStatus(err.message || "Upload error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-pink-200 bg-pink-50/50 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold text-pink-700">📸 Live Camera Verification Only</span>
        {!stream ? (
          <button type="button" onClick={startCamera} className="sakura-btn rounded-full px-4 py-1.5 text-xs font-bold">
            Open Camera
          </button>
        ) : (
          <button type="button" onClick={stopCamera} className="rounded-full bg-white border border-pink-200 px-3 py-1 text-xs font-bold text-pink-600">
            Close
          </button>
        )}
      </div>

      {stream && (
        <div className="space-y-2">
          <video ref={videoRef} autoPlay playsInline className="w-full max-h-64 rounded-xl bg-black object-cover" />
          <button
            type="button"
            disabled={busy}
            onClick={capturePhoto}
            className="sakura-btn w-full rounded-xl py-2 text-xs font-bold"
          >
            {busy ? "Uploading..." : "Capture & Upload Live Photo"}
          </button>
        </div>
      )}

      {status && <p className="text-[11px] font-semibold text-pink-700">{status}</p>}
    </div>
  );
}
