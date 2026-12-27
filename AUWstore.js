const NUMERO_WHATSAPP = "242067079825";

function ouvrirWhatsApp(message) {
    window.open("https://wa.me/" + NUMERO_WHATSAPP + "?text=" + encodeURIComponent(message), "_blank");
}

function toggleMenu() {
    document.querySelector(".menu").classList.toggle("actif");
}

// PROMO DES FÊTES : pour changer la durée, modifier la date "fin" (année-mois-jour, ce jour inclus)
const PROMO = { active: true, debut: "2026-12-27", fin: "2027-01-09",
    prix: { 10500: 8500, 7000: 5500 } }; // prix normal : prix promo

function promoEnCours() {
    const d = new Date();
    const jour = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    return PROMO.active && jour >= PROMO.debut && jour <= PROMO.fin;
}
function prixActuel(prix) { return promoEnCours() ? (PROMO.prix[prix] || prix) : prix; }
function fcfa(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + "\u00a0FCFA"; }

function article(bouton) {
    return {
        produit: bouton.dataset.produit,
        label: bouton.dataset.label || "Taille",
        choix: document.getElementById(bouton.dataset.taille).selectedOptions[0].text,
        prix: Number(bouton.dataset.valeur),
        acompte: Number(bouton.dataset.acompte),
        qte: 1
    };
}

// Panier (gardé en mémoire d'une page à l'autre)
let panier = [];
function chargerPanier() {
    try { panier = JSON.parse(localStorage.getItem("auw-panier")) || []; } catch (e) { panier = []; }
}
function sauver() {
    try { localStorage.setItem("auw-panier", JSON.stringify(panier)); } catch (e) {}
    afficherPanier();
}

document.body.insertAdjacentHTML("beforeend",
    '<dialog id="panier"><h2>Votre panier</h2><div id="lignes"></div>' +
    '<label for="paiement-choix">Mode de paiement</label>' +
    '<select id="paiement-choix"><option>MTN Mobile Money</option><option>Airtel Money</option><option>NDYC Paiement Advanced</option></select>' +
    '<label for="quartier">Quartier de livraison</label><input id="quartier" type="text">' +
    '<p id="totaux"></p><p class="note">Livraison en plus : 1 000 à 2 000 FCFA selon le quartier.</p>' +
    '<button type="button" class="btn-wa" id="envoyer">Envoyer sur WhatsApp</button>' +
    '<button type="button" class="btn-ligne" id="fermer">Fermer</button></dialog><p id="confirmation-ajout" role="status"></p>');

const fenetre = document.getElementById("panier");
const choixPaiement = document.getElementById("paiement-choix");

function totaux() {
    let total = 0, acompte = 0;
    panier.forEach(function (a) { total += prixActuel(a.prix) * a.qte; acompte += a.acompte * a.qte; });
    let texte = "Total articles : " + fcfa(total);
    if (choixPaiement.value === "NDYC Paiement Advanced") {
        texte += " | Acompte : " + fcfa(acompte) + " | Solde à la livraison : " + fcfa(total - acompte);
    }
    return texte;
}

function afficherPanier() {
    const lignes = document.getElementById("lignes");
    lignes.textContent = panier.length ? "" : "Votre panier est vide. Ajoutez un article depuis la boutique.";
    panier.forEach(function (a, i) {
        const ligne = document.createElement("div");
        ligne.className = "ligne";
        const texte = document.createElement("span");
        texte.textContent = a.produit + ", " + a.label.toLowerCase() + " " + a.choix + " : " + a.qte + " × " + fcfa(prixActuel(a.prix));
        ligne.appendChild(texte);
        [["−", -1, "Retirer un"], ["+", 1, "Ajouter un"]].forEach(function (c) {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = c[0];
            b.setAttribute("aria-label", c[2] + " " + a.produit);
            b.addEventListener("click", function () {
                a.qte += c[1];
                if (a.qte < 1) panier.splice(i, 1);
                sauver();
            });
            ligne.appendChild(b);
        });
        lignes.appendChild(ligne);
    });
    document.getElementById("badge-panier").textContent = panier.reduce(function (n, a) { return n + a.qte; }, 0);
    document.getElementById("totaux").textContent = panier.length ? totaux() : "";
    document.getElementById("envoyer").disabled = !panier.length;
}

let minuterie;
document.querySelectorAll(".js-ajouter").forEach(function (bouton) {
    bouton.addEventListener("click", function () {
        const neuf = article(bouton);
        const deja = panier.find(function (a) { return a.produit === neuf.produit && a.choix === neuf.choix; });
        if (deja) deja.qte += 1; else panier.push(neuf);
        sauver();
        const info = document.getElementById("confirmation-ajout");
        info.textContent = neuf.produit + " ajouté au panier";
        info.classList.add("visible");
        clearTimeout(minuterie);
        minuterie = setTimeout(function () { info.classList.remove("visible"); }, 2000);
    });
});

document.getElementById("ouvrir-panier").addEventListener("click", function () { fenetre.showModal(); });
document.getElementById("fermer").addEventListener("click", function () { fenetre.close(); });
choixPaiement.addEventListener("change", afficherPanier);
window.addEventListener("storage", function () { chargerPanier(); afficherPanier(); });
window.addEventListener("pageshow", function () { chargerPanier(); afficherPanier(); });

document.getElementById("envoyer").addEventListener("click", function () {
    const lignes = panier.map(function (a) {
        return "- " + a.qte + " × " + a.produit + ", " + a.label.toLowerCase() + " " + a.choix + " (" + fcfa(prixActuel(a.prix)) + " l'unité)";
    });
    ouvrirWhatsApp("Salut AUW ! Je veux commander :\n" + lignes.join("\n") + "\n" + totaux() +
        "\nPaiement : " + choixPaiement.value +
        "\nQuartier de livraison : " + (document.getElementById("quartier").value.trim() || "?"));
});

// Commande directe d'un seul article
document.querySelectorAll(".js-commander").forEach(function (bouton) {
    bouton.addEventListener("click", function () {
        const a = article(bouton);
        ouvrirWhatsApp("Salut AUW ! Je veux commander :\n- " + a.produit + " (" + fcfa(prixActuel(a.prix)) + ")\n- " +
            a.label + " : " + a.choix + "\n- Mode de paiement : ?\n- Quartier de livraison : ?");
    });
});

// Affichage de la promo
if (promoEnCours()) {
    document.querySelectorAll(".js-ajouter").forEach(function (b) {
        const prix = b.closest(".carte").querySelector(".prix");
        const ancien = document.createElement("s");
        ancien.textContent = fcfa(Number(b.dataset.valeur));
        prix.textContent = fcfa(prixActuel(Number(b.dataset.valeur))) + " ";
        prix.appendChild(ancien);
    });
    const boutique = document.querySelector("#boutique h2");
    if (boutique) boutique.insertAdjacentHTML("afterend", '<p class="bandeau">Promo des fêtes jusqu\'au ' + new Date(PROMO.fin + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) +
        ' : T-shirt ' + fcfa(prixActuel(10500)) + ', crop top ' + fcfa(prixActuel(7000)) + '. Avec NDYC Paiement Advanced, l\'acompte ne change pas et le solde passe à ' +
        fcfa(prixActuel(10500) - 7500) + ' (T-shirt) ou ' + fcfa(prixActuel(7000) - 5000) + ' (crop top).</p>');
}

// Le menu mobile se referme après un clic
document.querySelectorAll(".menu a").forEach(function (l) {
    l.addEventListener("click", function () { document.querySelector(".menu").classList.remove("actif"); });
});

// Autres boutons WhatsApp (message dans data-msg)
document.querySelectorAll(".js-wa").forEach(function (lien) {
    lien.addEventListener("click", function (e) {
        e.preventDefault();
        ouvrirWhatsApp(lien.dataset.msg);
    });
});

// Crop top : l'image change avec la couleur
const couleurCrop = document.getElementById("couleur-crop");
if (couleurCrop) {
    couleurCrop.addEventListener("change", function () {
        document.getElementById("img-crop").src = "crop-top-" + couleurCrop.value + ".jpg";
    });
}

// Installation comme application (PWA)
if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js");
    });
}
