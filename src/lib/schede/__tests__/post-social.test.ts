import { describe, expect, it } from "vitest";
import { chiaveTesto, daRileggere, lettoreDi, postDaApify, postDaCommentare, type PostLetto } from "../post-social";

const OGGI = new Date("2026-12-09T10:00:00Z");
const giorni = (n: number) => new Date(OGGI.getTime() - n * 86_400_000);
const post = (url: string, g: number, t = `Il post ${url} è abbastanza lungo da poterlo commentare con calma`): PostLetto => ({ social: "instagram", url, quando: giorni(g), testo: t });

describe("lettoreDi", () => {
  it("Instagram: il nome del profilo", () => {
    expect(lettoreDi("instagram", "https://www.instagram.com/collettivosardarch/")?.input).toEqual({ username: ["collettivosardarch"], resultsLimit: 3 });
    expect(lettoreDi("instagram", "https://www.instagram.com/p/DgNnD0gCJa3/")).toBeNull();
  });
  it("LinkedIn: pagina aziendale o profilo, anche da it.linkedin.com", () => {
    expect(lettoreDi("linkedin", "https://it.linkedin.com/company/sardarch")).toEqual({ attore: "harvestapi/linkedin-company-posts", input: { targetUrls: ["https://www.linkedin.com/company/sardarch"], maxPosts: 3 } });
    expect(lettoreDi("linkedin", "https://www.linkedin.com/in/mario-rossi/?x=1")?.attore).toBe("harvestapi/linkedin-profile-posts");
    expect(lettoreDi("linkedin", "https://www.linkedin.com/posts/abc")).toBeNull();
  });
  it("Facebook: il link della pagina", () => expect(lettoreDi("facebook", "https://facebook.com/collettivosardarch")?.attore).toBe("apify/facebook-posts-scraper"));
});

describe("postDaApify", () => {
  it("legge le tre forme (Instagram, Facebook, LinkedIn)", () => {
    expect(postDaApify("instagram", [{ timestamp: "2026-11-26T17:10:45.000Z", url: "https://www.instagram.com/p/A/", caption: "ciao" }])[0]).toMatchObject({ url: "https://www.instagram.com/p/A/", testo: "ciao" });
    expect(postDaApify("facebook", [{ time: "2026-11-15T10:42:50.000Z", url: "https://www.facebook.com/x/posts/1", text: "pil" }])[0].quando.toISOString()).toBe("2026-11-15T10:42:50.000Z");
    expect(postDaApify("linkedin", [{ linkedinUrl: "https://www.linkedin.com/posts/a", content: null, postedAt: { timestamp: 1794979296884 } }])[0]).toMatchObject({ testo: "" });
  });
  it("le foto: Instagram (con la descrizione), Facebook condiviso, LinkedIn", () => {
    const ig = postDaApify("instagram", [{ timestamp: "2026-11-23T09:07:35.000Z", url: "https://www.instagram.com/p/B/", caption: "", displayUrl: "https://cdn/x.jpg", alt: "Photo by DICO on November 23, 2026. May be an image of text." }])[0];
    expect(ig).toMatchObject({ immagine: "https://cdn/x.jpg", descrizione: "May be an image of text." });
    const fb = postDaApify("facebook", [{ time: "2026-12-04T05:35:01.000Z", url: "https://www.facebook.com/g/posts/1", text: "", sharedPost: { text: "Cantiere chiuso", media: [{ thumbnail: "https://cdn/y.jpg" }] } }])[0];
    expect(fb).toMatchObject({ testo: "Ha condiviso un post: Cantiere chiuso", immagine: "https://cdn/y.jpg" });
    expect(postDaApify("linkedin", [{ linkedinUrl: "https://www.linkedin.com/posts/a", content: "x", postedAt: { timestamp: 1794979296884 }, postImages: [{ url: "https://cdn/z.jpg" }] }])[0].immagine).toBe("https://cdn/z.jpg");
  });
  it("salta errori e righe senza data o link", () => {
    expect(postDaApify("facebook", [{ error: "no_items" }, { text: "senza data" }, null])).toEqual([]);
  });
});

describe("postDaCommentare", () => {
  it("solo l'ultimo mese, dal più recente, al massimo 3", () => {
    const r = postDaCommentare([post("a", 40), post("b", 2), post("c", 10), post("d", 5), post("e", 1)], [], OGGI);
    expect(r.map((p) => p.url)).toEqual(["e", "b", "d"]);
  });
  it("salta i post senza testo e quelli già proposti", () => {
    const r = postDaCommentare([post("a", 1, "corto"), post("b", 2), post("c", 3)], [{ url: "b" }], OGGI);
    expect(r.map((p) => p.url)).toEqual(["c"]);
  });
  it("un post di sola foto vale, senza foto no", () => {
    const r = postDaCommentare([{ ...post("foto", 1, ""), immagine: "https://cdn/x.jpg" }, post("vuoto", 2, "")], [], OGGI);
    expect(r.map((p) => p.url)).toEqual(["foto"]);
  });
  it("lo stesso testo su un altro social non si ripropone", () => {
    const t = "Quale ruolo possono avere l'arte e la cultura nei processi di rigenerazione delle aree interne?";
    const r = postDaCommentare([post("fb1", 1, t), post("fb2", 3)], [{ url: "ig1", testo: `${t} Vincitore del bando` }], OGGI);
    expect(r.map((p) => p.url)).toEqual(["fb2"]);
  });
  it("due post uguali nella stessa lettura: uno solo", () => {
    const t = "Lo stesso testo pubblicato due volte, lungo abbastanza";
    expect(postDaCommentare([post("a", 1, t), post("b", 2, t)], [], OGGI)).toHaveLength(1);
  });
});

describe("daRileggere", () => {
  const ig = { social: "instagram", url: "https://www.instagram.com/x/" };
  it("v3.170: anche le pagine mai guardate; non quelle dove Alessio ha detto «Nessun post da 3 mesi»", () => {
    expect(daRileggere({ ...ig, ultimo_post: null, controllato: false }, OGGI)).toBe(true);
    expect(daRileggere({ ...ig, ultimo_post: null, controllato: true }, OGGI)).toBe(false);
  });
  it("mai letto: sì", () => expect(daRileggere({ ...ig, ultimo_post: "2026-12-09" }, OGGI)).toBe(true));
  it("letto oggi: no; ieri: sì", () => {
    expect(daRileggere({ ...ig, ultimo_post: "2026-12-09", post_letti_il: OGGI.toISOString() }, OGGI)).toBe(false);
    expect(daRileggere({ ...ig, ultimo_post: "2026-12-09", post_letti_il: giorni(1).toISOString() }, OGGI)).toBe(true);
  });
});

it("chiaveTesto ignora accenti, maiuscole e simboli", () => expect(chiaveTesto("È ONLINE — il Piano!")).toBe("e online il piano"));
