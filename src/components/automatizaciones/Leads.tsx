"use client";
import { useEffect, useMemo, useState, type DragEvent } from "react";
import {
  aCSV, anadirLead, avisoDueno, EJEMPLOS, ETAPAS, etapaVecina, extraerLead, leadsIniciales, mismoContacto, moverEtapa, NEGOCIO_LEADS, recordatorios, respuestaAutomatica, T,
  type Canal, type Entrada, type Etapa, type Lead, type ResultadoAlta,
} from "@/lib/automatizaciones/leads";
import type { Lang } from "@/lib/content";
import s from "./Demo.module.css";
import k from "./Leads.module.css";

const TX = {
  aviso: { es: "Contactos ficticios de «Reformas Ejemplo». No escribas datos reales: todo se queda en tu navegador y nada se envía.", en: "Fictional contacts for “Example Renovations”. Don't type real details: everything stays in your browser and nothing is sent." },
  entrada: { es: "1 · Llega un contacto", en: "1 · A lead comes in" },
  form: { es: "Formulario web", en: "Website form" },
  pegar: { es: "Pegar un mensaje", en: "Paste a message" },
  nombre: { es: "Nombre", en: "Name" },
  email: { es: "Correo", en: "Email" },
  tel: { es: "Teléfono", en: "Phone" },
  mensaje: { es: "Mensaje", en: "Message" },
  canal: { es: "Por dónde llega", en: "Channel" },
  ejemplos: { es: "Ejemplos", en: "Examples" },
  procesar: { es: "Procesar contacto", en: "Process lead" },
  pegaAqui: { es: "Pega un DM, un correo o un WhatsApp…", en: "Paste a DM, an email or a WhatsApp message…" },
  resultado: { es: "2 · Qué ha hecho la automatización", en: "2 · What the automation did" },
  vacio: { es: "Procesa un contacto (o usa un ejemplo) para ver los pasos.", en: "Process a lead (or use an example) to see the steps." },
  p1: { es: "Datos extraídos", en: "Details extracted" },
  p2: { es: "Duplicados", en: "Duplicates" },
  nuevo: { es: "Contacto nuevo: se crea la ficha.", en: "New contact: record created." },
  fusion: { es: "Ya existía (mismo correo o teléfono): se fusiona y se añade el mensaje.", en: "Already existed (same email or phone): merged and message added." },
  incompleto: { es: "Sin correo ni teléfono: se guarda, pero no se puede comprobar si está repetido.", en: "No email or phone: saved, but it can't be checked for duplicates." },
  p3: { es: "Clasificación", en: "Classification" },
  respuesta: { es: "Respuesta automática al cliente · a los 5 min", en: "Automatic reply to the customer · after 5 min" },
  dueno: { es: "Aviso al dueño", en: "Owner alert" },
  ahora: { es: "ahora", en: "now" },
  tablero: { es: "Tablero", en: "Board" },
  hoja: { es: "Hoja", en: "Sheet" },
  pipeline: { es: "3 · Tu CRM", en: "3 · Your CRM" },
  exportar: { es: "Exportar a CSV", en: "Export to CSV" },
  mover: { es: "Mover a", en: "Move to" },
  sinNombre: { es: "Sin nombre", en: "No name" },
  dias: { es: "d", en: "d" },
  arrastra: { es: "Arrastra las tarjetas o usa las flechas.", en: "Drag the cards or use the arrows." },
  recordatorios: { es: "4 · Recordatorios", en: "4 · Reminders" },
  pasan: { es: "Simular que pasan (días)", en: "Simulate days passing" },
  limite: { es: "Avisar si no se mueve en (días)", en: "Remind me if not moved in (days)" },
  ninguno: { es: "Ningún contacto parado. Sube los días simulados para ver los avisos.", en: "No stalled leads. Increase the simulated days to see reminders." },
  creado: { es: "Alta", en: "Created" },
  etapa: { es: "Etapa", en: "Stage" },
  interes: { es: "Interés", en: "Interest" },
  prioridad: { es: "Prioridad", en: "Priority" },
  fuente: { es: "Fuente", en: "Source" },
  falta: { es: "falta", en: "missing" },
  reiniciar: { es: "Reiniciar", en: "Reset" },
} as const;

const CANALES: Canal[] = ["web", "instagram", "correo", "whatsapp"];

export default function Leads({ lang }: { lang: Lang }) {
  const t = (key: keyof typeof TX) => TX[key][lang];
  const negocio = NEGOCIO_LEADS[lang];
  const [base, setBase] = useState<Date | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [modo, setModo] = useState<"form" | "pegar">("pegar");
  const [canal, setCanal] = useState<Canal>("instagram");
  const [texto, setTexto] = useState("");
  const [f, setF] = useState({ nombre: "", email: "", telefono: "", mensaje: "" });
  const [ultimo, setUltimo] = useState<ResultadoAlta | null>(null);
  const [vista, setVista] = useState<"tablero" | "hoja">("tablero");
  const [pasan, setPasan] = useState(0);
  const [limite, setLimite] = useState(3);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [n, setN] = useState(4);
  // Tras mover una tarjeta con teclado, el foco sigue en el mismo control de esa tarjeta (que ya está en otra columna)
  const [foco, setFoco] = useState<{ id: string; ctl: "prev" | "next" | "sel" } | null>(null);
  useEffect(() => {
    if (!foco) return;
    const card = document.querySelector<HTMLElement>(`[data-lead="${foco.id}"]`);
    const el = card?.querySelector<HTMLElement>(`[data-ctl="${foco.ctl}"]`);
    (el && !(el as HTMLButtonElement).disabled ? el : card?.querySelector<HTMLElement>('[data-ctl="sel"]'))?.focus();
    setFoco(null);
  }, [foco, leads]);

  const reiniciar = () => {
    const d = new Date();
    setBase(d);
    setLeads(leadsIniciales(d, lang));
    setUltimo(null);
    setPasan(0);
    setN(4);
  };
  useEffect(reiniciar, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const ahora = useMemo(() => (base ? new Date(base.getTime() + pasan * 86_400_000) : null), [base, pasan]);
  const avisos = useMemo(() => (ahora ? recordatorios(leads, ahora, limite, lang) : []), [leads, ahora, limite, lang]);

  if (!ahora) return <div className={`${s.frame} ${s.pad}`}>…</div>;

  const procesar = (e: Entrada) => {
    if (!e.texto.trim() && !e.email && !e.telefono) return;
    const r = anadirLead(leads, extraerLead(e, ahora, `L-${n}`));
    setN(n + 1);
    setLeads(r.leads);
    setUltimo(r);
  };

  /** El ejemplo de duplicado necesita que exista el primer mensaje de Carla: si no está, se procesa antes. */
  const procesarDuplicado = () => {
    const [original, , dup] = EJEMPLOS[lang];
    let lista = leads;
    let i = n;
    const nuevoDup = extraerLead(dup.entrada, ahora, "tmp");
    if (!lista.some((l) => mismoContacto(l, nuevoDup))) {
      lista = anadirLead(lista, extraerLead(original.entrada, new Date(ahora.getTime() - 3_600_000), `L-${i}`)).leads;
      i++;
    }
    const r = anadirLead(lista, { ...nuevoDup, id: `L-${i}` });
    setN(i + 1);
    setLeads(r.leads);
    setUltimo(r);
  };

  const mover = (id: string, etapa: Etapa) => setLeads((l) => moverEtapa(l, id, etapa, ahora));

  const soltar = (ev: DragEvent, etapa: Etapa) => {
    ev.preventDefault();
    const id = ev.dataTransfer.getData("text/plain") || arrastrando;
    if (id) mover(id, etapa);
    setArrastrando(null);
  };

  const descargar = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([aCSV(leads)], { type: "text/csv;charset=utf-8" }));
    a.download = lang === "es" ? "contactos-crm.csv" : "crm-leads.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const diasDe = (l: Lead) => Math.max(0, Math.floor((ahora.getTime() - new Date(l.actualizado).getTime()) / 86_400_000));
  const lead = ultimo ? leads.find((l) => l.id === ultimo.lead.id) ?? ultimo.lead : null;
  const valor = (v: string) => v || <span className={s.empty}>— {t("falta")}</span>;

  return (
    <div className={s.demo}>
      <p className={s.notice}>{t("aviso")}</p>
      <div className={s.split}>
        <section className={s.frame} aria-labelledby="ld-in">
          <div className={s.bar}>
            <b id="ld-in">{t("entrada")}</b>
            <div className={k.tabs} role="group" aria-label={t("entrada")}>
              <button type="button" aria-pressed={modo === "pegar"} onClick={() => setModo("pegar")}>
                {t("pegar")}
              </button>
              <button type="button" aria-pressed={modo === "form"} onClick={() => setModo("form")}>
                {t("form")}
              </button>
            </div>
          </div>
          {modo === "pegar" ? (
            <form
              className={`${s.pad} ${s.demo}`}
              onSubmit={(e) => {
                e.preventDefault();
                procesar({ canal, texto });
                setTexto("");
              }}
            >
              <div className={s.btnRow} role="group" aria-label={t("ejemplos")}>
                {EJEMPLOS[lang].map((x, i) => (
                  <button key={x.titulo} type="button" className={s.chip} onClick={() => (i === 2 ? procesarDuplicado() : procesar(x.entrada))}>
                    {x.titulo}
                  </button>
                ))}
              </div>
              <label className={s.control}>
                {t("canal")}
                <select value={canal} onChange={(e) => setCanal(e.target.value as Canal)}>
                  {CANALES.filter((c) => c !== "web").map((c) => (
                    <option key={c} value={c}>
                      {T.canal[c][lang]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={s.control}>
                {t("mensaje")}
                <textarea className={k.area} rows={5} maxLength={2000} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={t("pegaAqui")} />
              </label>
              <button type="submit" className="btn solid" disabled={!texto.trim()}>
                {t("procesar")}
              </button>
            </form>
          ) : (
            <form
              className={`${s.pad} ${s.demo}`}
              onSubmit={(e) => {
                e.preventDefault();
                procesar({ canal: "web", texto: f.mensaje, nombre: f.nombre, email: f.email, telefono: f.telefono });
                setF({ nombre: "", email: "", telefono: "", mensaje: "" });
              }}
            >
              <div className={s.controls}>
                {(["nombre", "email", "telefono"] as const).map((c) => (
                  <label key={c} className={s.control}>
                    {t(c === "telefono" ? "tel" : c)}
                    <input type={c === "email" ? "email" : c === "telefono" ? "tel" : "text"} value={f[c]} maxLength={120} autoComplete="off" onChange={(e) => setF({ ...f, [c]: e.target.value })} />
                  </label>
                ))}
              </div>
              <label className={s.control}>
                {t("mensaje")}
                <textarea className={k.area} rows={4} maxLength={2000} value={f.mensaje} onChange={(e) => setF({ ...f, mensaje: e.target.value })} />
              </label>
              <button type="submit" className="btn solid" disabled={!f.mensaje.trim() && !f.email.trim() && !f.telefono.trim()}>
                {t("procesar")}
              </button>
            </form>
          )}
        </section>

        <section className={s.frame} aria-labelledby="ld-out" aria-live="polite">
          <div className={s.bar}>
            <b id="ld-out">{t("resultado")}</b>
          </div>
          {!ultimo || !lead ? (
            <p className={`${s.pad} ${s.small}`}>{t("vacio")}</p>
          ) : (
            <div className={`${s.pad} ${s.demo}`}>
              <ol className={k.steps}>
                <li>
                  <b>{t("p1")}</b>
                  <ul className={s.fields}>
                    <li><span>{t("nombre")}</span><b>{valor(lead.nombre)}</b></li>
                    <li><span>{t("email")}</span><b>{valor(lead.email)}</b></li>
                    <li><span>{t("tel")}</span><b>{valor(lead.telefono)}</b></li>
                  </ul>
                </li>
                <li>
                  <b>{t("p2")}</b>
                  <p className={s.small}>{ultimo.incompleto ? t("incompleto") : ultimo.fusionado ? t("fusion") : t("nuevo")}</p>
                </li>
                <li>
                  <b>{t("p3")}</b>
                  <p className={k.badges}>
                    <span className={`${s.badge} ${s.presupuesto}`}>{T.interes[lead.interes][lang]}</span>
                    <span className={`${s.badge} ${lead.urgencia === "alta" ? s.urgente : s.gris}`}>{T.urgencia[lead.urgencia][lang]}</span>
                    <span className={`${s.badge} ${s.ok}`}>{T.etapa[lead.etapa][lang]}</span>
                    <span className={`${s.badge} ${s.gris}`}>{T.canal[lead.canal][lang]}</span>
                  </p>
                </li>
              </ol>
              <div>
                <p className={s.h4}>{t("respuesta")}</p>
                <div className={s.bubble}>{respuestaAutomatica(lead, negocio, lang)}</div>
              </div>
              <div className={s.phone}>
                <div className={s.notifHead}>
                  <span>{t("dueno")}</span>
                  <span>{t("ahora")}</span>
                </div>
                <div className={s.notif}>{avisoDueno(lead, ultimo.fusionado, lang)}</div>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className={s.frame} aria-labelledby="ld-crm">
        <div className={s.bar}>
          <b id="ld-crm">{t("pipeline")}</b>
          <div className={k.tabs} role="group" aria-label={t("pipeline")}>
            <button type="button" aria-pressed={vista === "tablero"} onClick={() => setVista("tablero")}>
              {t("tablero")}
            </button>
            <button type="button" aria-pressed={vista === "hoja"} onClick={() => setVista("hoja")}>
              {t("hoja")}
            </button>
          </div>
        </div>
        {vista === "tablero" ? (
          <>
            <p className={`${s.small} ${k.hint}`}>{t("arrastra")}</p>
            <div className={k.board}>
              {ETAPAS.map((etapa) => {
                const col = leads.filter((l) => l.etapa === etapa);
                return (
                  <section
                    key={etapa}
                    className={`${k.col} ${arrastrando ? k.drop : ""}`}
                    aria-label={`${T.etapa[etapa][lang]} (${col.length})`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => soltar(e, etapa)}
                  >
                    <h3 className={k.colHead}>
                      {T.etapa[etapa][lang]} <span>{col.length}</span>
                    </h3>
                    {col.map((l) => {
                      const prev = etapaVecina(l.etapa, -1);
                      const next = etapaVecina(l.etapa, 1);
                      const nom = l.nombre || l.email || l.telefono || t("sinNombre");
                      return (
                        <article
                          key={l.id}
                          data-lead={l.id}
                          className={`${k.card} ${ultimo?.lead.id === l.id ? k.fresh : ""}`}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", l.id);
                            setArrastrando(l.id);
                          }}
                          onDragEnd={() => setArrastrando(null)}
                        >
                          <b>{nom}</b>
                          <span className={s.small}>
                            {T.interes[l.interes][lang]} · {T.canal[l.canal][lang]}
                          </span>
                          <span className={k.meta}>
                            {l.urgencia === "alta" && <span className={`${s.badge} ${s.urgente}`}>{T.urgencia.alta[lang]}</span>}
                            <span className={s.tag}>
                              {diasDe(l)} {t("dias")}
                            </span>
                          </span>
                          <span className={k.move}>
                            <button type="button" data-ctl="prev" disabled={!prev} onClick={() => { if (prev) { mover(l.id, prev); setFoco({ id: l.id, ctl: "prev" }); } }} aria-label={prev ? `${t("mover")} ${T.etapa[prev][lang]}: ${nom}` : undefined}>
                              ←
                            </button>
                            <select data-ctl="sel" aria-label={`${t("etapa")}: ${nom}`} value={l.etapa} onChange={(e) => { mover(l.id, e.target.value as Etapa); setFoco({ id: l.id, ctl: "sel" }); }}>
                              {ETAPAS.map((x) => (
                                <option key={x} value={x}>
                                  {T.etapa[x][lang]}
                                </option>
                              ))}
                            </select>
                            <button type="button" data-ctl="next" disabled={!next} onClick={() => { if (next) { mover(l.id, next); setFoco({ id: l.id, ctl: "next" }); } }} aria-label={next ? `${t("mover")} ${T.etapa[next][lang]}: ${nom}` : undefined}>
                              →
                            </button>
                          </span>
                        </article>
                      );
                    })}
                  </section>
                );
              })}
            </div>
          </>
        ) : (
          <div className={s.tableWrap}>
            <table className={`${s.table} ${s.cards}`}>
              <thead>
                <tr>
                  {(["nombre", "email", "tel", "etapa", "interes", "prioridad", "fuente", "creado"] as const).map((c) => (
                    <th key={c} scope="col">
                      {t(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id}>
                    <td data-label={t("nombre")}>{l.nombre || "—"}</td>
                    <td data-label={t("email")}>{l.email || "—"}</td>
                    <td data-label={t("tel")}>{l.telefono || "—"}</td>
                    <td data-label={t("etapa")}>{T.etapa[l.etapa][lang]}</td>
                    <td data-label={t("interes")}>{T.interes[l.interes][lang]}</td>
                    <td data-label={t("prioridad")}>{T.urgencia[l.urgencia][lang]}</td>
                    <td data-label={t("fuente")}>{T.canal[l.canal][lang]}</td>
                    <td data-label={t("creado")}>{l.creado.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className={`${s.form} ${k.foot}`}>
          <button type="button" className={`${s.iconBtn} ${s.send}`} onClick={descargar} disabled={!leads.length}>
            {t("exportar")}
          </button>
          <button type="button" className={s.iconBtn} onClick={reiniciar}>
            {t("reiniciar")}
          </button>
        </div>
      </section>

      <section className={s.frame} aria-labelledby="ld-rec">
        <div className={s.bar}>
          <b id="ld-rec">{t("recordatorios")}</b>
        </div>
        <div className={`${s.pad} ${s.demo}`}>
          <div className={s.controls}>
            <label className={s.control}>
              {t("pasan")}
              <input type="number" min={0} max={60} value={pasan} onChange={(e) => setPasan(Math.max(0, Math.min(60, Number(e.target.value) || 0)))} />
            </label>
            <label className={s.control}>
              {t("limite")}
              <input type="number" min={1} max={30} value={limite} onChange={(e) => setLimite(Math.max(1, Math.min(30, Number(e.target.value) || 1)))} />
            </label>
          </div>
          <div aria-live="polite">
            {avisos.length === 0 ? (
              <p className={s.small}>{t("ninguno")}</p>
            ) : (
              <ul className={k.reminders}>
                {avisos.map((r) => (
                  <li key={r.lead.id} className={s.bubble}>
                    {r.texto}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
