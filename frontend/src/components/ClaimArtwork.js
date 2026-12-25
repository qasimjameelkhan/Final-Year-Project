import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";

// "This artwork is mine": file an authorship claim with proof.
const ClaimArtwork = () => {
  const { artId } = useParams();
  const [params] = useSearchParams();
  const mine = params.get("mine"); // the claimant's own upload, if it was rejected as a copy
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.user);

  const [art, setArt] = useState(null);
  const [message, setMessage] = useState("");
  const [links, setLinks] = useState("");
  const [files, setFiles] = useState([]);
  const [agree, setAgree] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    axios
      .get(`/api/v1/arts/getSinglePublicArt/${artId}`)
      .then(({ data }) => setArt(data.art))
      .catch(() => setArt(null)); // not public (e.g. still under review): claim without preview
  }, [artId]);

  const linkList = links.split(/\s+/).filter(Boolean);
  const hasProof = files.length > 0 || linkList.length > 0;

  const submit = async (e) => {
    e.preventDefault();
    const form = new FormData();
    form.append("claimedArtId", artId);
    if (mine) form.append("claimantArtId", mine);
    form.append("message", message);
    form.append("links", JSON.stringify(linkList));
    [...files].forEach((f) => form.append("files", f));
    setSending(true);
    try {
      await axios.post("/api/v1/disputes", form, { withCredentials: true });
      toast.success("Claim filed. The listing is paused while a moderator reviews it.");
      navigate("/artist-dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not file the claim");
    } finally {
      setSending(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        <p>
          Please <Link to="/auth" className="text-indigo-600 underline">log in</Link> to file an authorship claim.
        </p>
      </div>
    );
  }
  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-800 mb-2">Report Stolen Artwork</h1>
      <p className="text-gray-600 mb-6">
        Tell us why this artwork is yours. While we review your claim the listing is paused and
        can't be sold. If it was already sold, the buyer is refunded when a claim is accepted.
      </p>

      {art && (
        <div className="flex gap-4 items-center glass shadow rounded-lg p-4 mb-6">
          <img src={art.imageUrl} alt={art.title} className="w-28 h-28 object-cover rounded" />
          <div>
            <p className="font-semibold">{art.title}</p>
            <p className="text-sm text-gray-500">Uploaded by {art.user?.username}</p>
          </div>
        </div>
      )}

      <form onSubmit={submit} className="glass shadow rounded-lg p-6 space-y-4">
        <label className="block">
          <span className="font-medium">Why is this your work?</span>
          <textarea
            rows={4}
            className="mt-1 w-full border rounded p-2"
            placeholder="When and how you created it, where you first posted it…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <span className="text-xs text-gray-500">At least 20 characters.</span>
        </label>

        <label className="block">
          <span className="font-medium">Links to your earlier posts</span>
          <textarea
            rows={2}
            className="mt-1 w-full border rounded p-2"
            placeholder="https://instagram.com/… (one per line)"
            value={links}
            onChange={(e) => setLinks(e.target.value)}
          />
        </label>

        <label className="block">
          <span className="font-medium">Proof files</span>
          <input type="file" multiple className="mt-1 block" onChange={(e) => setFiles(e.target.files)} />
          <span className="text-xs text-gray-500">
            Work-in-progress photos, layered PSD/Procreate files, the original high-resolution file (up to 5).
          </span>
        </label>

        <label className="flex gap-2 items-start text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            I confirm this is my original work. I understand that a false claim can earn my account a strike.
          </span>
        </label>

        <button
          className="bg-red-600 text-white px-5 py-2 rounded disabled:opacity-50"
          disabled={sending || !agree || message.trim().length < 20 || !hasProof}
        >
          {sending ? "Filing…" : "File claim"}
        </button>
      </form>
    </div>
  );
};

export default ClaimArtwork;
