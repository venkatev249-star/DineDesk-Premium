import { Link } from "react-router-dom";
import { ArrowRight, Leaf, Award, Sparkles } from "lucide-react";

export function AboutPage() {
  return (
    <div className="bg-[#F8F6F0]">
      <section className="border-b border-[#EAE4D8] bg-[#173D32] py-20 text-center text-[#F8F6F0] lg:py-24">
        <div className="mx-auto max-w-3xl px-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B62]">
            Our Heritage
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium sm:text-6xl">
            Quiet Luxury, Rooted in Craft
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#F8F6F0]/75 sm:text-base">
            Founded on Mercer Row, DineDesk pairs classical European discipline with
            the abundance of small American coastal fisheries and biodynamic farms.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:px-10">
        <div className="overflow-hidden rounded-sm border border-[#B89B62]/30 shadow-lg">
          <img
            src="/images/story-chef.jpg"
            alt="Executive Chef Matteo Conti finishing a tasting plate"
            className="aspect-[3/4] w-full object-cover"
          />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#967C48]">
            The Kitchen
          </p>
          <h2 className="mt-3 font-display text-4xl font-semibold text-[#173D32]">
            Led by Executive Chef Matteo Conti
          </h2>
          <p className="mt-5 text-base leading-relaxed text-[#242722]/80">
            Trained across Milan, Lyon, and Kyoto, Chef Conti brings an architectural
            restraint to every dish. Sauces are clarified slowly over forty-eight hours;
            pastas are rolled to paper transparency each afternoon; every garnish earns
            its place on the ceramic plate.
          </p>
          <p className="mt-4 text-base leading-relaxed text-[#242722]/80">
            Our dining room mirrors the kitchen: deep forest green velvet, warm ivory
            linens, brushed brass lighting, and acoustics designed so conversation
            always feels effortless and private.
          </p>

          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {[
              { icon: Leaf, title: "Seasonal", text: "Menus evolve quarterly with peak harvests." },
              { icon: Award, title: "Line-Caught", text: "Direct partnerships with day-boat fishers." },
              { icon: Sparkles, title: "House-Crafted", text: "Butters, stocks, and ferments made daily." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-sm border border-[#EAE4D8] bg-white/60 p-5">
                <Icon className="h-5 w-5 text-[#B89B62]" />
                <h3 className="mt-3 font-display text-xl font-semibold text-[#173D32]">
                  {title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5E6258]">{text}</p>
              </div>
            ))}
          </div>

          <Link
            to="/reservations"
            className="mt-10 inline-flex items-center gap-2 rounded-sm bg-[#173D32] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F0] transition hover:bg-[#102A22]"
          >
            Reserve Your Table
            <ArrowRight className="h-4 w-4 text-[#B89B62]" />
          </Link>
        </div>
      </section>

      <section className="border-t border-[#EAE4D8] bg-[#EAE4D8]/45 py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="overflow-hidden rounded-sm border border-[#B89B62]/30">
            <img
              src="/images/ambiance-cta.jpg"
              alt="DineDesk interior dining room"
              className="aspect-[16/8] w-full object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
