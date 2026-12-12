import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin, GraduationCap, Clock, ShieldCheck, BadgeIndianRupee, Truck } from "lucide-react";
import { api } from "@/lib/api";
import { useWaitlist } from "@/context/WaitlistContext";

const HERO = "/landing_page.webp";
const PERKS = [
  [Clock, "Max 1-day delivery", "Order today, materials on site by tomorrow."],
  [ShieldCheck, "Genuine brands", "Sourced directly from authorised dealers."],
  [BadgeIndianRupee, "Best prices", "Transparent pricing, no haggling needed."],
  [Truck, "Doorstep unloading", "We deliver and unload at your site."],
];

export default function Home() {
  const [cats, setCats] = useState([]);
  const { setOpen: setWaitlistOpen } = useWaitlist();
  useEffect(() => {
    api.get("/categories").then((r) => setCats(r.data));
  }, []);

  return (
    <main>
      <section className="max-w-7xl mx-auto px-5 md:px-8 pt-12 md:pt-20 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 fade-up">
          <div className="coming-soon-banner rounded-full px-4 py-1.5 mb-3" role="status">
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-brand">Coming soon</span>
          </div>
          <span className="inline-block text-xs font-semibold uppercase tracking-[0.2em] bg-brand/20 text-ink px-3 py-1 rounded-full">Construction supplies, simplified</span>
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-[1.02] mt-6 tracking-tight" data-testid="hero-heading">
            Building materials,<br />delivered within <span className="bg-brand px-2">1 day.</span>
          </h1>
          <p className="text-base md:text-lg text-muted mt-6 max-w-lg">
            Cement, steel, house electricals, plumbing, bathware, paints and more from trusted brands — ordered in minutes and delivered to you within a day.
          </p>
          <p className="font-bold text-ink mt-5 max-w-lg">Join our waitlist and be among the first few users to get attractive early bird offers.</p>
          <div className="flex flex-wrap gap-3 mt-8">
            <button type="button" onClick={() => setWaitlistOpen(true)} className="bg-ink text-white px-6 py-3 rounded-full font-semibold hover:opacity-90 transition-colors" data-testid="hero-waitlist-button">
              Join our waitlist
            </button>
            <a href="#categories" className="bg-white border border-line text-ink px-6 py-3 rounded-full font-semibold flex items-center gap-2 hover:opacity-90 transition-colors" data-testid="hero-shop-button">
              Shop categories <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
        <div className="lg:col-span-6 relative fade-up" style={{ animationDelay: "120ms" }}>
          <img src={HERO} alt="Construction site" className="w-full aspect-[5/4] object-cover rounded-2xl" />
          <div className="absolute -bottom-6 left-6 bg-white border border-line rounded-xl px-5 py-4 shadow-xl">
            <p className="font-display font-extrabold text-3xl">24h</p>
            <p className="text-xs text-muted">max delivery time</p>
          </div>
        </div>
      </section>

      <section id="early-bird" className="max-w-7xl mx-auto px-5 md:px-8 mt-20">
        <div className="bg-ink text-white rounded-2xl p-8 md:p-10">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Join our Waitlist and get exclusive limited launch benefits</span>
          <h2 className="font-display font-extrabold text-3xl md:text-4xl tracking-tight mt-3">Early Bird Offers For First 50 People to Join</h2>
          <div className="grid md:grid-cols-2 gap-5 mt-8">
            <div className="bg-white/10 rounded-xl p-6">
              <p className="text-brand font-display font-extrabold text-4xl">15% OFF</p>
              <p className="font-semibold text-lg mt-2">First 25 people to join</p>
              <p className="text-white/75 mt-1">On your first 3 orders.</p>
            </div>
            <div className="bg-white/10 rounded-xl p-6">
              <p className="text-brand font-display font-extrabold text-4xl">10% OFF</p>
              <p className="font-semibold text-lg mt-2">Next 25 people to join</p>
              <p className="text-white/75 mt-1">On your first 3 orders.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="max-w-7xl mx-auto px-5 md:px-8 mt-24">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-line border border-line rounded-xl overflow-hidden">
          {PERKS.map(([Icon, t, d]) => (
            <div key={t} className="bg-paper p-6">
              <Icon className="w-6 h-6 text-brand-dark" />
              <p className="font-semibold mt-4">{t}</p>
              <p className="text-sm text-muted mt-1">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="categories" className="max-w-7xl mx-auto px-5 md:px-8 mt-24">
        <h2 className="font-display font-extrabold text-3xl md:text-4xl tracking-tight">Shop by category</h2>
        <p className="text-muted mt-2 text-base md:text-lg">Everything you need, in one place.</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 mt-10">
          {cats.map((c, i) => (
            <Link key={c.id} to={`/category/${c.id}`} className="group relative aspect-[4/3] rounded-xl overflow-hidden fade-up" style={{ animationDelay: `${i * 60}ms` }} data-testid={`category-card-${c.name.toLowerCase()}`}>
              <img src={c.image} alt={c.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-0 p-5 text-white">
                <p className="font-display font-bold text-xl md:text-2xl">{c.name}</p>
                <p className="text-xs md:text-sm text-white/80 mt-1 hidden sm:block">{c.description}</p>
              </div>
              <ArrowRight className="absolute top-4 right-4 w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          ))}
        </div>
      </section>

      <section id="about" className="max-w-7xl mx-auto px-5 md:px-8 mt-24 grid lg:grid-cols-12 gap-10 items-center" data-testid="about-section">
        <div className="lg:col-span-5">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-dark">About us</span>
          <h2 className="font-display font-extrabold text-3xl md:text-4xl tracking-tight mt-3">Built by IIT Kharagpur alumni.</h2>
        </div>
        <div className="lg:col-span-7 bg-white border border-line rounded-2xl p-8 flex gap-5">
          <GraduationCap className="w-10 h-10 text-brand-dark shrink-0" />
          <p className="text-muted text-base md:text-lg leading-relaxed">
            Pingu is a startup founded by IIT Kharagpur alumni with one goal: make buying construction materials, home electricals, paints and more as easy as ordering groceries. We work directly with authorised dealers so homeowners, repair agencies, contractors and builders get genuine brands at fair prices — delivered to you within just a day.
          </p>
        </div>
      </section>

      <section id="locations" className="max-w-7xl mx-auto px-5 md:px-8 mt-24" data-testid="locations-section">
        <h2 className="font-display font-extrabold text-3xl md:text-4xl tracking-tight">Where we deliver</h2>
        <p className="text-muted mt-2 text-base md:text-lg">We will serve these areas in Kolkata in different phases — more coming soon.</p>
        <div className="grid sm:grid-cols-3 gap-4 md:gap-6 mt-10">
          {["Salt Lake - Phase 1", "New Town - Phase 1", "Chinar Park - Phase 1", "Kaikhali - Phase 1", "Nager Bazar - Phase 2", "Dum Dum - Phase 2", "Bangur - Phase 3", "Dum Dum Park - Phase 3", "South Kolkata - Phase 4", "Central Kolkata - Phase 5", "Behala - Phase 6", "Suburbs - Phase 7"].map((l) => (
            <div key={l} className="bg-brand/20 border border-[#F2D27A] rounded-xl p-6 flex items-center gap-4 hover:-translate-y-1 transition-transform" data-testid={`location-${l.toLowerCase().replace(" ", "-")}`}>
              <span className="w-11 h-11 rounded-full bg-ink grid place-items-center"><MapPin className="w-5 h-5 text-brand" /></span>
              <div><p className="font-display font-bold text-xl">{l}</p><p className="text-sm text-muted">Kolkata · 1-day delivery</p></div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
