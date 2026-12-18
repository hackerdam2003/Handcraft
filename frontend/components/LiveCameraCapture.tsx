"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LiveCameraCapture({ onUploaded }: { onUploaded: (url: string) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  // Attach MediaStream AFTER <video> element is mounted so preview is never black!
  useEffect(() => {
    const v = videoRef.current;
    if (v && stream) {
      v.srcObject = stream;
      v.play().catch(() => {});
    }
    return () => {
      if (v) v.srcObject = null;
    };
  }, [stream]);

  // Stop camera cleanly if component unmounts
  useEffect(() => {
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [stream]);

  async function startCamera(mode: "environment" | "user" = facing) {
    setStatus("");
    try {
      stream?.getTracks().forEach((t) => t.stop());
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      setFacing(mode);
      setStream(s);
    } catch {
      try {
        const fallback = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        setStream(fallback);
      } catch {
        setStatus("Camera permission denied. Please allow camera access or use the Native Camera button below.");
      }
    }
  }

  function stopCamera() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
    setRecording(false);
  }

  async function uploadBlob(blob: Blob, ext: string, contentType: string, label: string) {
    const fileName = `live-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
    const { error } = await supabase.storage.from("craft-media").upload(fileName, blob, {
      contentType,
      upsert: false,
    });
    if (error) throw error;
    const { data } = supabase.storage.from("craft-media").getPublicUrl(fileName);
    onUploaded(data.publicUrl);
    setStatus(`✓ ${label} added!`);
  }

  async function capturePhoto() {
    const v = videoRef.current;
    if (!v || v.videoWidth === 0 || v.videoHeight === 0) {
      setStatus("Camera is still loading — wait 1 second and tap Capture Photo again.");
      return;
    }
    setBusy(true);
    setStatus("Uploading live photo...");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);

      const blob: Blob = await new Promise((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Capture failed"))), "image/jpeg", 0.9)
      );
      await uploadBlob(blob, "jpg", "image/jpeg", "Live photo");
    } catch (err: any) {
      setStatus(err.message || "Upload error.");
    } finally {
      setBusy(false);
    }
  }

  async function handleNativeCapture(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setStatus("Uploading live camera capture...");
    try {
      const isVid = file.type.startsWith("video/");
      const ext = isVid ? "mp4" : "jpg";
      await uploadBlob(file, ext, file.type || (isVid ? "video/mp4" : "image/jpeg"), isVid ? "Live video" : "Live photo");
    } catch (err: any) {
      setStatus(err.message || "Upload error.");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  function startVideo() {
    if (!stream) return;
    const chunks: BlobPart[] = [];
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
      ? "video/webm;codecs=vp8"
      : MediaRecorder.isTypeSupported("video/webm")
      ? "video/webm"
      : MediaRecorder.isTypeSupported("video/mp4")
      ? "video/mp4"
      : "";

    const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    recorderRef.current = rec;
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = async () => {
      setRecording(false);
      setBusy(true);
      setStatus("Uploading live video...");
      try {
        const type = mimeType || "video/webm";
        const ext = type.includes("mp4") ? "mp4" : "webm";
        const blob = new Blob(chunks, { type });
        await uploadBlob(blob, ext, type, "Live video");
      } catch (err: any) {
        setStatus(err.message || "Video upload error.");
      } finally {
        setBusy(false);
      }
    };
    rec.start();
    setRecording(true);
    setStatus("Recording live video (max 20s)...");
    setTimeout(() => {
      if (rec.state === "recording") rec.stop();
    }, 20000);
  }

  return (
    <div className="rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold accent-text">Live Camera Capture (Photo + Max 20s Video)</span>
        <div className="flex items-center gap-2">
          {!stream ? (
            <button type="button" onClick={() => startCamera(facing)} className="sakura-btn rounded-full px-4 py-1.5 text-xs font-extrabold">
              Open Camera
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => startCamera(facing === "environment" ? "user" : "environment")}
                className="rounded-full bg-white border border-[#f1e6ee] px-3 py-1 text-xs font-bold text-[#1b1421]"
              >
                Flip
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="rounded-full bg-white border border-[#f1e6ee] px-3 py-1 text-xs font-bold text-[#6c6178]"
              >
                Close
              </button>
            </>
          )}
        </div>
      </div>

      {stream && (
        <div className="space-y-2.5">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full max-h-72 rounded-xl bg-black object-cover"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy || recording}
              onClick={capturePhoto}
              className="sakura-btn rounded-full py-2.5 text-xs font-extrabold disabled:opacity-50"
            >
              {busy ? "Uploading..." : "Capture Photo"}
            </button>
            {!recording ? (
              <button
                type="button"
                disabled={busy}
                onClick={startVideo}
                className="rounded-full border border-pink-300 bg-white py-2.5 text-xs font-extrabold accent-text disabled:opacity-50"
              >
                Record Video (20s)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => recorderRef.current?.stop()}
                className="rounded-full bg-rose-600 py-2.5 text-xs font-extrabold text-white"
              >
                Stop &amp; Save Video
              </button>
            )}
          </div>
        </div>
      )}

      {/* Reliable Native Mobile Live Camera Fallback (camera-only via capture="environment") */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <label className="cursor-pointer rounded-full border border-pink-200 bg-white px-3.5 py-1.5 text-[11px] font-extrabold text-[#1b1421] hover:border-pink-400 transition">
          Take Photo (Phone Camera)
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={busy}
            onChange={handleNativeCapture}
            className="hidden"
          />
        </label>
        <label className="cursor-pointer rounded-full border border-pink-200 bg-white px-3.5 py-1.5 text-[11px] font-extrabold text-[#1b1421] hover:border-pink-400 transition">
          Record Video (Phone Camera)
          <input
            type="file"
            accept="video/*"
            capture="environment"
            disabled={busy}
            onChange={handleNativeCapture}
            className="hidden"
          />
        </label>
      </div>

      {status && <p className="text-[11px] font-bold accent-text">{status}</p>}
    </div>
  );
}
