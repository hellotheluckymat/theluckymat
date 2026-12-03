import Image from "next/image";
import Link from "next/link";
import { offerBySlug } from "@/lib/offers";
import { PARK_PRICE } from "@/lib/park";
import s from "./home.module.css";

const tiles = [
  { href: "/hens", name: "Hens", price: offerBySlug("hens")!.from, launch: offerBySlug("hens")!.launch },
  { href: "/park", name: "Park", price: `$${PARK_PRICE.one} a class` },
  { href: "/private", name: "Private", price: offerBySlug("private")!.from },
  { href: "/corporate", name: "Corporate", price: offerBySlug("corporate")!.from, launch: offerBySlug("corporate")!.launch },
  { href: "/brands", name: "Brands", price: offerBySlug("brands")!.from },
];

const photos = [
  { src: "/photos/club-group-cream.jpg", alt: "Four friends stretching together on the mat", caption: "bring the mates" },
  { src: "/photos/maddi-reclining-cream.jpg", alt: "Maddi on the mat with a hand weight", caption: "learn with Maddi" },
  { src: "/photos/maddi-jump-cream.jpg", alt: "Maddi jumping mid air, arms up", caption: "lucky to move" },
];

export default function Home() {
  return (
    <>
      <section className={s.hero}>
        <div className={`wrap ${s.heroGrid}`}>
          <div className={s.heroCopy}>
            <p className="label">Mobile mat Pilates · Melbourne</p>
            <h1 className="display" style={{ marginTop: 16 }}>Learn with Maddi</h1>
            <p className={`italic ${s.tag}`}>lucky to move</p>
            <p className={s.body}>
              Mat Pilates that turns up where your people are. Hens, workplaces, parks and launches. We bring the mats.
              You bring the crew.
            </p>
            <div className={s.actions}>
              <Link className="btn" href="/nye">Book NYE</Link>
              <Link className="btn ghost" href="/hens">Plan an event</Link>
            </div>
          </div>
          <Image className={s.cherub} src="/brand/cherub-transparent.png" alt="" width={700} height={483} priority />
        </div>
      </section>

      <section className={`${s.strip} ${s.nyeStrip}`}>
        <div className="wrap">
          <p className="label">Thu 31 Dec · Sweat out the year · Our first ever class</p>
          <Link className="btn ghost" href="/nye">Join the waitlist</Link>
        </div>
      </section>

      <section className={`wrap ${s.club}`}>
        <p className="label">The Lucky Mat club</p>
        <h2 className="display">We bring the mats, you bring the mates</h2>
        <div className={s.photos}>
          {photos.map((p) => (
            <figure key={p.src} className={s.photo}>
              <Image src={p.src} alt={p.alt} width={900} height={1125} sizes="(max-width: 760px) 100vw, 33vw" />
              <figcaption className="italic">{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className={`wrap ${s.pick}`}>
        <h2 className="display">Pick your mat</h2>
        <div className={s.tiles}>
          {tiles.map((t) => (
            <Link key={t.href} href={t.href} className={s.tile}>
              <span className={`sport ${s.name}`}>{t.name}</span>
              <p className={`mono ${s.price}`}>{t.price}</p>
              {"launch" in t && t.launch && <p className={`label ${s.launch}`}>{t.launch.replace("Launching ", "From ")}</p>}
            </Link>
          ))}
        </div>
        <div className={s.rules}>
          <div>
            <p className="label">We bring the mats</p>
            <p>You bring the mates. Mats, music and Maddi, wherever you are.</p>
          </div>
          <div>
            <p className="label">Members only</p>
            <p>Everyone&apos;s a member. Book once and you&apos;re in the club.</p>
          </div>
        </div>
      </section>
    </>
  );
}
