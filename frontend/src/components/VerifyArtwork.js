import React, { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

// Public page: upload any image and check it against the blockchain registry.
const VerifyArtwork = () => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onPick = (e) => {
    const f = e.target.files[0];
    setFile(f || null);
    setResult(null);
    setError("");
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const onVerify = async (e) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await axios.post("/api/v1/arts/verify", form);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-800 mb-2">Verify an Artwork</h1>
      <p className="text-gray-600 mb-6">
        Upload an image to check whether it is registered on the blockchain, who created it
        first, and when.
      </p>

      <form onSubmit={onVerify} className="glass shadow rounded-lg p-6">
        <input type="file" accept="image/*" onChange={onPick} className="mb-4 block w-full" />
        {preview && <img src={preview} alt="Selected" className="max-h-64 rounded mb-4" />}
        <button
          type="submit"
          disabled={!file || loading}
          className="bg-indigo-600 text-white px-5 py-2 rounded disabled:opacity-50"
        >
          {loading ? "Checking…" : "Verify"}
        </button>
      </form>

      {error && <p className="mt-4 text-red-600">{error}</p>}

      {result && (
        <div className="mt-6 glass shadow rounded-lg p-6">
          {result.registered ? (
            <>
              <p className="text-green-700 font-semibold text-lg mb-2">
                ✓ Registered original artwork
              </p>
              <p className="text-gray-700">
                First recorded on {new Date(result.record.registeredAt).toLocaleString()}.{" "}
                <Link to={`/art/${result.record.artId}`} className="text-indigo-600 underline">
                  View artwork and certificate
                </Link>
              </p>
            </>
          ) : result.similar?.length ? (
            <>
              <p className="text-amber-700 font-semibold text-lg mb-2">
                ⚠ Not the registered file, but it looks like a copy of:
              </p>
              <ul className="list-disc pl-5 text-gray-700">
                {result.similar.map((s) => (
                  <li key={s.artId}>
                    <Link to={`/art/${s.artId}`} className="text-indigo-600 underline">
                      {s.title}
                    </Link>{" "}
                    <span className="text-gray-500">
                      {s.kind === "crop"
                        ? "(a cropped or zoomed-in copy)"
                        : s.kind === "edited"
                        ? `(an edited copy, ${Math.round(((64 - s.distance) / 64) * 100)}% alike)`
                        : `(the same picture, resized or re-saved, ${Math.round(((64 - s.distance) / 64) * 100)}% alike)`}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-gray-500 mt-2">
                Open the artwork to see who registered it first and when.
              </p>
            </>
          ) : (
            <p className="text-gray-700">
              This image is not registered on ArtistryHub's blockchain registry.
            </p>
          )}
          <p className="text-xs text-gray-400 mt-4 break-all">Fingerprint: {result.fileHash}</p>
        </div>
      )}
    </div>
  );
};

export default VerifyArtwork;