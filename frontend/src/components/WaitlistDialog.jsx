import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useWaitlist } from "@/context/WaitlistContext";
import { api } from "@/lib/api";

export const WaitlistDialog = () => {
  const { open, setOpen } = useWaitlist();
  const [waitlist, setWaitlist] = useState({ name: "", email: "", contact: "", street: "", building_number: "", district: "", pincode: "" });
  const [districts, setDistricts] = useState([]);

  useEffect(() => {
    let cancelled = false;

    fetch(`${import.meta.env.BASE_URL}west_bengal_districts.csv`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load West Bengal districts");
        }
        return response.text();
      })
      .then((csv) => {
        // The CSV's first column is "District"; skip the header row.
        const cleanCsv = csv.charCodeAt(0) === 0xFEFF ? csv.slice(1) : csv;
        const rows = cleanCsv.split(/\r?\n/).filter(Boolean);
        const headers = rows[0].split(",").map((header) => header.trim().toLowerCase());
        const districtColumn = headers.indexOf("district");

        if (districtColumn === -1) {
          throw new Error('The CSV must contain a "District" column.');
        }

        const names = rows
          .slice(1)
          .map((row) => row.split(",")[districtColumn]?.trim())
          .filter(Boolean);

        if (!cancelled) {
          setDistricts([...new Set(names)]);
        }
      })
      .catch((error) => {
        console.error("District list loading failed:", error);
      });

    return () => {
      cancelled = true;
    };
  }, []);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-paper border-line" data-testid="waitlist-dialog">
        <DialogHeader>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-dark">Get early access</span>
          <DialogTitle className="font-display font-extrabold text-3xl md:text-4xl tracking-tight">Join our Waitlist</DialogTitle>
          <DialogDescription className="text-muted">First 25 signups get 15% off on first 3 orders, next 25 signups get 10% off on first 3 orders!</DialogDescription>
        </DialogHeader>
        {submitted ? (
          <div className="rounded-xl bg-brand/20 border border-[#F2D27A] p-5 font-semibold" role="status">
            Thank you for joining the waitlist! We'll be in touch.
          </div>
        ) : (
          <form className="grid sm:grid-cols-2 gap-5" onSubmit={async (event) => {
            event.preventDefault();
            setSubmitting(true);
            setSubmitError("");
            try {
              await api.post("/waitlist", waitlist);
              setSubmitted(true);
            } catch (error) {
              setSubmitError(error?.response?.data?.detail || "We couldn't submit your details. Please try again.");
            } finally {
              setSubmitting(false);
            }
          }}>
            <label className="block text-sm font-semibold">Name *
              <input required minLength={2} value={waitlist.name} onChange={(e) => setWaitlist({ ...waitlist, name: e.target.value })} className="mt-2 w-full rounded-lg border border-line px-4 py-3 font-normal" autoComplete="name" />
            </label>
            <label className="block text-sm font-semibold">Email
              <input type="email" value={waitlist.email} onChange={(e) => setWaitlist({ ...waitlist, email: e.target.value })} className="mt-2 w-full rounded-lg border border-line px-4 py-3 font-normal" autoComplete="email" />
            </label>
            <label className="block text-sm font-semibold">Contact number *
				<input
					required
					type="tel"
					inputMode="numeric"
					pattern="[0-9]{10}"
					minLength={10}
					maxLength={10}
					title="Please enter a valid 10-digit phone number"
					value={waitlist.contact}
					onChange={(e) => {
					const value = e.target.value.replace(/\D/g, "").slice(0, 10);
					setWaitlist({ ...waitlist, contact: value });
					}}
					placeholder="Enter 10-digit mobile number"
					className="mt-2 w-full rounded-lg border border-line px-4 py-3 font-normal"
					autoComplete="tel"
				/>
				</label>
            <label className="block text-sm font-semibold">Street *
              <input required value={waitlist.street} onChange={(e) => setWaitlist({ ...waitlist, street: e.target.value })} className="mt-2 w-full rounded-lg border border-line px-4 py-3 font-normal" autoComplete="address-line1" />
            </label>
            <label className="block text-sm font-semibold">Building number *
              <input required value={waitlist.building_number} onChange={(e) => setWaitlist({ ...waitlist, building_number: e.target.value })} className="mt-2 w-full rounded-lg border border-line px-4 py-3 font-normal" />
            </label>
            <label className="block text-sm font-semibold">District *
              <select
                required
                value={waitlist.district}
                onChange={(e) => setWaitlist({ ...waitlist, district: e.target.value })}
                className="mt-2 w-full rounded-lg border border-line px-4 py-3 font-normal bg-white"
              >
                <option value="">Select your district</option>
                {districts.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">Pincode *
              <input required inputMode="numeric" pattern="[0-9]{6}" minLength={6} maxLength={6} value={waitlist.pincode} onChange={(e) => setWaitlist({ ...waitlist, pincode: e.target.value })} className="mt-2 w-full rounded-lg border border-line px-4 py-3 font-normal" autoComplete="postal-code" />
            </label>
            {submitError && <p className="sm:col-span-2 text-sm text-red-600" role="alert">{submitError}</p>}
            <div className="sm:col-span-2">
              <button type="submit" disabled={submitting} className="bg-ink text-white px-7 py-3 rounded-full font-semibold hover:opacity-90 disabled:opacity-50">
                {submitting ? "Submitting..." : "Submit"}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
