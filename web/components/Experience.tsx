"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { PROJECT, STATUS_COLOR, TOWERS, sqft, unitsFor, type Lighting, type Unit } from "@/lib/data";
import Booking from "./Booking";
import Plan from "./Plan";
import type { Stage } from "./Scene";

const Loading = () => <div className="loading" role="status"><span>{PROJECT.name}</span><i /></div>;
const Scene = dynamic(() => import("./Scene"), { ssr: false, loading: Loading });
const Tour = dynamic(() => import("./Tour"), { ssr: false, loading: Loading });

function Facts({ unit }: { unit: Unit }) {
  return (
    <dl className="facts">
      <div><dt>Area</dt><dd>{unit.area} m² ({sqft(unit.area)} sq ft)</dd></div>
      <div><dt>Bedrooms</dt><dd>{unit.type.bedrooms}</dd></div>
      <div><dt>Bathrooms</dt><dd>{unit.type.bathrooms}</dd></div>
      <div><dt>Balconies</dt><dd>{unit.type.balconies.length} ({unit.balconyArea} m²)</dd></div>
    </dl>
  );
}

const Badge = ({ unit }: { unit: Unit }) => <span className="badge"><i style={{ background: STATUS_COLOR[unit.status] }} />{unit.status}</span>;

function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="modal-body">
        <button className="close" onClick={onClose}>Close</button>
        {children}
      </div>
    </dialog>
  );
}

export default function Experience() {
  const [stage, setStage] = useState<Stage>("hero");
  const [towerId, setTowerId] = useState("A");
  const [level, setLevel] = useState<number | null>(null);
  const [unitId, setUnitId] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [light, setLight] = useState<Lighting>("sunset");
  const [modal, setModal] = useState<"about" | "book" | null>(null);
  const [tour, setTour] = useState(false);

  const tower = TOWERS.find((t) => t.id === towerId)!;
  const units = level ? unitsFor(towerId, level) : [];
  const unit = units.find((u) => u.id === unitId) ?? null;
  const card = units.find((u) => u.id === (hovered ?? unitId)) ?? null;

  const pickLevel = (t: string, n: number) => { setTowerId(t); setLevel(n); setUnitId(null); setStage("floors"); };
  const openFloor = () => { setUnitId(null); setHovered(null); setStage("floor"); };
  // Mouse: a click opens the plan. Touch: the first tap shows the card, the card's button opens the plan.
  const pickUnit = (id: string) => {
    setUnitId(id);
    if (window.matchMedia("(hover: hover)").matches) setStage("plan");
  };

  return (
    <main>
      <div className="canvas">
        <Scene stage={stage} towerId={towerId} level={level} unitId={unitId} light={light} paused={tour || stage === "plan"}
          onPickLevel={pickLevel} onPickUnit={pickUnit} onHoverUnit={setHovered} onViewPlan={openFloor} />
      </div>

      <header>
        <button className="brand" onClick={() => { setStage("hero"); setLevel(null); setUnitId(null); }}>{PROJECT.name}</button>
        <nav>
          <button onClick={() => setModal("about")}>About</button>
          <button onClick={() => setModal("book")}>Contact</button>
          <button className="btn" onClick={() => setModal("book")}>Book a viewing</button>
        </nav>
      </header>

      {stage === "hero" && (
        <section className="hero">
          <h1>{PROJECT.name}</h1>
          <p>{PROJECT.tagline}</p>
          <button className="btn" onClick={() => setStage("floors")}>Choose your floor</button>
        </section>
      )}

      {stage === "floors" && (
        <aside className="panel picker" aria-label="Floor picker">
          <div className="tabs">
            {TOWERS.map((t) => <button key={t.id} aria-pressed={t.id === towerId} onClick={() => { setTowerId(t.id); setLevel(null); }}>{t.name}</button>)}
          </div>
          <ol>
            {Array.from({ length: tower.levels }, (_, i) => tower.levels - i).map((n) => {
              const free = unitsFor(towerId, n).filter((u) => u.status === "Available").length;
              return (
                <li key={n}>
                  <button aria-pressed={n === level} onClick={() => pickLevel(towerId, n)}>
                    <span>Level {n}</span><small>{free} available</small>
                  </button>
                </li>
              );
            })}
          </ol>
          {level && <button className="btn" onClick={openFloor}>View floor plan</button>}
        </aside>
      )}

      {stage === "floor" && level && (
        <>
          <div className="crumb">
            <button className="btn ghost" onClick={() => setStage("floors")}>Back to floors</button>
            <h2>{tower.name}, Level {level}</h2>
          </div>
          <aside className="panel units" aria-label="Apartments on this floor">
            {card ? (
              <div className="unit-card" aria-live="polite">
                <h3>{card.type.label}</h3>
                <p>{card.number} <Badge unit={card} /></p>
                <Facts unit={card} />
                <button className="btn" onClick={() => { setUnitId(card.id); setStage("plan"); }}>Open apartment plan</button>
              </div>
            ) : <p>Point at or tap an apartment to see its details.</p>}
            <ul>
              {units.map((u) => (
                <li key={u.id}>
                  <button aria-pressed={u.id === unitId} onClick={() => setUnitId(u.id)} onMouseEnter={() => setHovered(u.id)} onMouseLeave={() => setHovered(null)}>
                    <span>{u.number}, {u.type.label}</span><Badge unit={u} />
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </>
      )}

      {stage === "plan" && unit && (
        <section className="sheet" aria-label={`Apartment ${unit.number}`}>
          <div className="sheet-info">
            <button className="btn ghost" onClick={() => setStage("floor")}>Back to floor</button>
            <h2>{unit.type.label}</h2>
            <p>{unit.number}, {tower.name} <Badge unit={unit} /></p>
            <Facts unit={unit} />
            <button className="btn" onClick={() => setTour(true)}>Take the 360° tour</button>
            <button className="btn" disabled={unit.status === "Sold"} onClick={() => setModal("book")}>
              {unit.status === "Sold" ? "Sold" : "Book a viewing"}
            </button>
          </div>
          <div className="sheet-plan"><Plan unit={unit} /></div>
        </section>
      )}

      {tour && unit && <Tour unit={unit} light={light} onClose={() => setTour(false)} />}

      {stage !== "plan" && !tour && (
        <div className="lighting tabs" role="group" aria-label="Lighting">
          {(["day", "sunset", "night"] as const).map((l) => (
            <button key={l} aria-pressed={l === light} onClick={() => setLight(l)}>{l[0].toUpperCase() + l.slice(1)}</button>
          ))}
        </div>
      )}

      {modal === "about" && (
        <Modal label="About" onClose={() => setModal(null)}>
          <h2>About {PROJECT.name}</h2>
          <p>Two towers of two and three bedroom homes set in landscaped gardens beside the water. Every home has at least one private balcony.</p>
          <p>Aster Tower rises 18 levels and Briar Tower 14, with four apartments to a floor.</p>
          <p><small>Solenne is a concept project made for a software assignment. Homes, areas and availability are illustrative.</small></p>
        </Modal>
      )}
      {modal === "book" && (
        <Modal label="Book a viewing" onClose={() => setModal(null)}>
          <Booking apartment={unit && stage === "plan" ? `${unit.number} (${unit.type.label})` : ""} />
        </Modal>
      )}
    </main>
  );
}
