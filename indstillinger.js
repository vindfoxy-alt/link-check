// api, t() og oversaetSiden() kommer fra checks.js, som indlæses først
oversaetSiden();

const boks = document.getElementById("gulAdvarsel");
const gemt = document.getElementById("gemt");

// Vis den gemte indstilling, når siden åbner (standard: slået fra)
api.storage.sync.get({ gulAdvarsel: false }).then((indstillinger) => {
  boks.checked = indstillinger.gulAdvarsel;
});

// Gem med det samme, når brugeren klikker
boks.addEventListener("change", async () => {
  await api.storage.sync.set({ gulAdvarsel: boks.checked });
  gemt.textContent = t("gemt", "Gemt ✓");
  setTimeout(() => { gemt.textContent = ""; }, 1500);
});

// Google Safe Browsing: flueben (bruger den indbyggede nøgle) eller brugerens egen nøgle
const googleBoks = document.getElementById("brugGoogle");
const noegleFelt = document.getElementById("noegle");
const noegleStatus = document.getElementById("noegleStatus");

async function visNoegleStatus() {
  const gemt = await api.storage.local.get({ safeBrowsingNoegle: "", brugGoogle: false });
  googleBoks.checked = gemt.brugGoogle || !!gemt.safeBrowsingNoegle;
  googleBoks.disabled = !!gemt.safeBrowsingNoegle;              // egen nøgle = altid slået til
  if (gemt.safeBrowsingNoegle) {
    noegleStatus.textContent = t("noegleEgen", "Slået til med din egen nøgle.");
  } else if (gemt.brugGoogle && INDBYGGET_NOEGLE) {
    noegleStatus.textContent = t("noegleTil", "Slået til.");
  } else if (gemt.brugGoogle) {
    noegleStatus.textContent = t("noegleMangler", "Denne version har ingen indbygget nøgle. Indsæt din egen nøgle nedenfor.");
  } else {
    noegleStatus.textContent = t("noegleFra", "Slået fra.");
  }
}
visNoegleStatus();

// Firefox: bed om lov til at sende adresser til Google (browsingActivity i manifest.json).
// Skal ske lige når brugeren klikker. Chrome har ikke denne type tilladelse.
async function faaLovFraFirefox() {
  if (!api.runtime.getBrowserInfo || !api.permissions || !api.permissions.request) return true;   // ikke Firefox
  try {
    return await api.permissions.request({ data_collection: ["browsingActivity"] });
  } catch {
    return true;   // ældre Firefox uden denne type tilladelse
  }
}

googleBoks.addEventListener("change", async () => {
  if (googleBoks.checked && !(await faaLovFraFirefox())) {
    googleBoks.checked = false;                                  // brugeren sagde nej
  }
  await api.storage.local.set({ brugGoogle: googleBoks.checked });
  visNoegleStatus();
});

document.getElementById("gemNoegle").addEventListener("click", async () => {
  const noegle = noegleFelt.value.trim();
  if (!noegle) return;
  if (!(await faaLovFraFirefox())) return;
  await api.storage.local.set({ safeBrowsingNoegle: noegle });
  noegleFelt.value = "";
  visNoegleStatus();
});

document.getElementById("fjernNoegle").addEventListener("click", async () => {
  await api.storage.local.remove("safeBrowsingNoegle");
  visNoegleStatus();
});

// IT-supportens e-mail til "Meld til IT"
const emailFelt = document.getElementById("itEmail");

api.storage.sync.get({ itEmail: "" }).then((gemt) => {
  emailFelt.value = gemt.itEmail;
});

document.getElementById("gemEmail").addEventListener("click", async () => {
  await api.storage.sync.set({ itEmail: emailFelt.value.trim() });
  gemt.textContent = t("gemt", "Gemt ✓");
  setTimeout(() => { gemt.textContent = ""; }, 1500);
});

// Liste over sider, brugeren stoler på, med en "Fjern"-knap ved hver
async function visBetroede() {
  const liste = document.getElementById("betroedeListe");
  const { betroedeSider } = await api.storage.local.get({ betroedeSider: [] });
  liste.textContent = "";
  if (betroedeSider.length === 0) {
    const tom = document.createElement("li");
    tom.textContent = t("ingenEndnu", "Ingen endnu.");
    liste.appendChild(tom);
    return;
  }
  for (const side of betroedeSider) {
    const punkt = document.createElement("li");
    punkt.textContent = side + " ";
    const fjern = document.createElement("button");
    fjern.textContent = t("fjern", "Fjern");
    fjern.addEventListener("click", async () => {
      const nyListe = betroedeSider.filter(s => s !== side);
      await api.storage.local.set({ betroedeSider: nyListe });
      visBetroede();
    });
    punkt.appendChild(fjern);
    liste.appendChild(punkt);
  }
}
visBetroede();

// Link til statistik-siden
document.getElementById("statistikLink").addEventListener("click", (event) => {
  event.preventDefault();
  api.tabs.create({ url: api.runtime.getURL("statistik.html") });
});
