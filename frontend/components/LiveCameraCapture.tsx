"use client";
import { useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Props {
  sellerId: string;
  onUploaded: (publicUrl: string) => void;
}

export default function LiveCameraCapture({ sellerId, onUploaded }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCamera = async () => {
    setError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: true,
      });
      setStream(mediaStream);
      if (videoRef.current) videoRef.current.srcObject = mediaStream;
    } catch {
      setError("Camera access denied. Live photo/video requires camera permission on HTTPS.");
    }
  };

  const stopCamera = () => {
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
  };

  const uploadBlob = async (blob: Blob, ext: string, contentType: string) => {
    setUploading(true);
    setError(null);
    try {
      const filePath = `${sellerId}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("craft-media")
        .upload(filePath, blob, { contentType, upsert: false });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("craft-media").getPublicUrl(filePath);
      onUploaded(data.publicUrl);
    } catch (err: any) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const takeLivePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 1080;
    canvas.height = videoRef.current.videoHeight || 1080;
    canvas.getContext("2d")?.drawImage(videoRef.current, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) uploadBlob(blob, "webp", "image/webp");
      },
      "image/webp",
      0.85
    );
  };

  const startLiveVideo = () => {
    if (!stream) return;
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      uploadBlob(blob, "webm", "video/webm");
    };
    recorder.start();
    recorderRef.current = recorder;
    setRecording(true);
    setTimeout(() => {
      if (recorder.state === "recording") {
        recorder.stop();
        setRecording(false);
      }
    }, 20000);
  };

  const stopLiveVideo = () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
      setRecording(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <p className="mb-2 text-xs font-medium text-amber-400">
        Live Camera Only — Gallery uploads are disabled for authenticity.
      </p>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="mb-3 aspect-video w-full rounded-lg bg-black object-cover"
      />
      {error && <p className="mb-2 text-xs text-red-400">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {!stream ? (
          <button
            type="button"
            onClick={startCamera}
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
          >
            Open Rear Camera
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={uploading || recording}
              onClick={takeLivePhoto}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {uploading ? "Uploading..." : "Click Live Photo"}
            </button>
            {!recording ? (
              <button
                type="button"
                disabled={uploading}
                onClick={startLiveVideo}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50"
              >
                Record Video (Max 20s)
              </button>
            ) : (
              <button
                type="button"
                onClick={stopLiveVideo}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white"
              >
                Stop & Upload Video
              </button>
            )}
            <button
              type="button"
              onClick={stopCamera}
              className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-300"
            >
              Close Camera
            </button>
          </>
        )}
      </div>
    </div>
  );
}
