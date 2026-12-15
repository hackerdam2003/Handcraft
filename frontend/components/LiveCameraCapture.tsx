"use client";
import { useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LiveCameraCapture({ onUploaded }: { onUploaded: (url: string) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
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
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
    setRecording(false);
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

      const fileName = `live-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.webp`;
      const { error } = await supabase.storage.from("craft-media").upload(fileName, blob, {
        contentType: "image/webp",
      });
      if (error) throw error;

      const { data } = supabase.storage.from("craft-media").getPublicUrl(fileName);
      onUploaded(data.publicUrl);
      setStatus("✓ Live photo added! You can capture more photos or a short video.");
    } catch (err: any) {
      setStatus(err.message || "Upload error.");
    } finally {
      setBusy(false);
    }
  }

  function startVideo() {
    if (!stream) return;
    const chunks: BlobPart[] = [];
    const rec = new MediaRecorder(stream, { mimeType: "video/webm" });
    recorderRef.current = rec;
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = async () => {
      setRecording(false);
      setBusy(true);
      setStatus("Uploading live video...");
      try {
        const blob = new Blob(chunks, { type: "video/webm" });
        const fileName = `live-vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.webm`;
        const { error } = await supabase.storage.from("craft-media").upload(fileName, blob, {
          contentType: "video/webm",
        });
        if (error) throw error;
        const { data } = supabase.storage.from("craft-media").getPublicUrl(fileName);
        onUploaded(data.publicUrl);
        setStatus("✓ Live video added!");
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
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold accent-text">Live Camera Capture (Photo + Max 20s Video)</span>
        {!stream ? (
          <button type="button" onClick={startCamera} className="sakura-btn rounded-full px-4 py-1.5 text-xs font-bold">
            Open Camera
          </button>
        ) : (
          <button type="button" onClick={stopCamera} className="rounded-full bg-white border border-[#f1e6ee] px-3 py-1 text-xs font-bold text-[#6c6178]">
            Close Camera
          </button>
        )}
      </div>

      {stream && (
        <div className="space-y-2.5">
          <video ref={videoRef} autoPlay playsInline muted className="w-full max-h-64 rounded-xl bg-black object-cover" />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy || recording}
              onClick={capturePhoto}
              className="sakura-btn rounded-full py-2 text-xs font-extrabold disabled:opacity-50"
            >
              Capture Photo
            </button>
            {!recording ? (
              <button
                type="button"
                disabled={busy}
                onClick={startVideo}
                className="rounded-full border border-pink-300 bg-white py-2 text-xs font-extrabold accent-text disabled:opacity-50"
              >
                Record Video (20s)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => recorderRef.current?.stop()}
                className="rounded-full bg-rose-600 py-2 text-xs font-extrabold text-white"
              >
                Stop & Save Video
              </button>
            )}
          </div>
        </div>
      )}

      {status && <p className="text-[11px] font-bold accent-text">{status}</p>}
    </div>
  );
}
