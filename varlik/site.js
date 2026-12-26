// OMSI Garaj sitesi. Betik yoksa sayfa yine okunur ve indirilir.
(function () {
  "use strict";
  var kok = document.documentElement;
  kok.classList.add("js");

  var hareketAzalt = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // ---- Tabela: sonsuz rulo. Her durağın konumu (data-d), geçerli durağa göre hesaplanır. ----
  var tabela = document.getElementById("tabela");
  var zamanlar = [];
  var dondu = null;
  var goster = null;

  if (tabela) {
    var on = tabela.parentNode;
    var bez = tabela.querySelector(".bez");
    var duraklar = Array.prototype.slice.call(document.querySelectorAll(".durak"));
    var yazilar = Array.prototype.slice.call(document.querySelectorAll(".yazi"));
    var durum = document.querySelector(".gizli[role=status]");
    var lis = Array.prototype.slice.call(bez.querySelectorAll("li"));
    var adlar = lis.map(function (li) { return li.textContent; });
    var sayi = lis.length;
    var k = 0;

    function mod(n) { return ((n % sayi) + sayi) % sayi; }
    // -1: bir üstte, 0: ortada, 1: bir altta, sayi-2: en altta (gizli). Sarma bir kez atlanır.
    function konum(i, durak) { return ((i - durak + 1 + sayi) % sayi) - 1; }

    function gecmisi() {
      zamanlar.forEach(clearTimeout);
      zamanlar = [];
    }

    goster = function (yeniDurak, sessiz) {
      var eski = k;
      k = mod(yeniDurak);
      // Sarma: alttan çıkan ad, görünen dilimin hemen dışında (üstte ya da altta) başlar ve dilime kayarak girer.
      // Böylece sarmayla gelen ad, ayrılan adla aynı dilimde kalmaz.
      var sarnlar = [];
      var baslangic = {};
      lis.forEach(function (li, i) {
        var yeni = konum(i, k), eskiKonum = konum(i, eski);
        if (Math.abs(yeni - eskiKonum) > 1) {
          sarnlar.push(li);
          var ileri = ((yeni - eskiKonum) % sayi + sayi) % sayi === 1;
          baslangic[i] = ileri ? yeni - 1 : yeni + 1;
        }
      });
      sarnlar.forEach(function (li) { li.classList.add("anlik"); });
      lis.forEach(function (li, i) {
        li.setAttribute("data-d", String(baslangic[i] !== undefined ? baslangic[i] : konum(i, k)));
      });
      void bez.offsetWidth;
      sarnlar.forEach(function (li) { li.classList.remove("anlik"); });
      lis.forEach(function (li, i) {
        if (baslangic[i] !== undefined) li.setAttribute("data-d", String(konum(i, k)));
      });

      duraklar.forEach(function (d, i) { d.classList.toggle("aktif", i === k); });
      yazilar.forEach(function (y, i) { y.classList.toggle("aktif", i === k); });
      if (durum && !sessiz) durum.textContent = "Durak: " + adlar[k];
      on.classList.add("doner");
      clearTimeout(dondu);
      dondu = setTimeout(function () { on.classList.remove("doner"); }, 760);
    };

    // Açılış: Plaka'dan başlar, Tekerlekler, Koltuklar, sonra Parça ekle'de durur.
    function acilis() {
      if (hareketAzalt) return;
      goster(3, true);
      [2, 1, 0].forEach(function (durak, i) {
        zamanlar.push(setTimeout(function () { goster(durak, true); }, 900 + i * 1100));
      });
    }

    tabela.querySelectorAll(".kumanda-dugme").forEach(function (dugme) {
      dugme.addEventListener("click", function () {
        gecmisi();
        goster(k + Number(dugme.getAttribute("data-yon")));
      });
    });

    tabela.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        gecmisi();
        goster(k + (e.key === "ArrowDown" ? 1 : -1));
      }
    });

    // Parmakla kaydırma: yalnız dikey hareket sayılır.
    var basla = null;
    tabela.addEventListener("pointerdown", function (e) {
      basla = { y: e.clientY, id: e.pointerId };
    });
    tabela.addEventListener("pointerup", function (e) {
      if (!basla || basla.id !== e.pointerId) return;
      var fark = e.clientY - basla.y;
      basla = null;
      if (Math.abs(fark) > 36) {
        gecmisi();
        goster(k + (fark < 0 ? 1 : -1));
      }
    });
    tabela.addEventListener("pointercancel", function () { basla = null; });

    // Hat üzerindeki görüntülü duraklar: tabelayı çevirir, tabelaya gelir ve odağı orada tutar.
    Array.prototype.slice.call(document.querySelectorAll("a[data-durak]")).forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        gecmisi();
        goster(Number(a.getAttribute("data-durak")));
        tabela.scrollIntoView({ block: "center", behavior: hareketAzalt ? "auto" : "smooth" });
        tabela.focus({ preventScroll: true });
      });
    });

    if (hareketAzalt) goster(0, true);
    else acilis();
  }

  // ---- Mod süzgeci: yalnız betik varken görünür ----
  var sur = document.querySelector(".sur");
  if (sur) {
    sur.hidden = false;
    var dugmeler = Array.prototype.slice.call(sur.querySelectorAll(".sur-dugme"));
    var satirlar = Array.prototype.slice.call(document.querySelectorAll(".modsatir"));
    dugmeler.forEach(function (dugme) {
      dugme.addEventListener("click", function () {
        var tur = dugme.getAttribute("data-sur");
        dugmeler.forEach(function (d) { d.setAttribute("aria-pressed", d === dugme ? "true" : "false"); });
        satirlar.forEach(function (s) {
          s.hidden = !(tur === "hepsi" || s.getAttribute("data-tur") === tur);
        });
      });
    });
  }

  // ---- SHA-256 kopyalama ----
  Array.prototype.slice.call(document.querySelectorAll("[data-kopyala]")).forEach(function (dugme) {
    var ilk = dugme.textContent;
    dugme.addEventListener("click", function () {
      var metin = dugme.getAttribute("data-kopyala");
      // Pano erişimi yoksa değer seçilir; kullanıcı Ctrl+C ile kopyalar.
      function sec() {
        var kod = dugme.parentNode.parentNode.querySelector("code");
        if (!kod) return;
        var aralik = document.createRange();
        aralik.selectNodeContents(kod);
        var secim = window.getSelection();
        secim.removeAllRanges();
        secim.addRange(aralik);
        dugme.textContent = "Seçildi, Ctrl+C";
        setTimeout(function () { dugme.textContent = ilk; }, 2500);
      }
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        sec();
        return;
      }
      navigator.clipboard.writeText(metin).then(function () {
        dugme.textContent = "Kopyalandı";
        setTimeout(function () { dugme.textContent = ilk; }, 2000);
      }, sec);
    });
  });

  // ---- Büyük resim penceresi: Esc yerel dialog ile kapanır ----
  var buyut = null;
  function pencere() {
    if (buyut) return buyut;
    buyut = document.createElement("dialog");
    buyut.className = "buyut";
    var kapat = document.createElement("button");
    kapat.type = "button";
    kapat.className = "kapat";
    kapat.textContent = "Kapat";
    kapat.addEventListener("click", function () { buyut.close(); });
    var img = document.createElement("img");
    img.alt = "";
    buyut.appendChild(img);
    buyut.appendChild(kapat);
    buyut.addEventListener("click", function (e) {
      if (e.target === buyut) buyut.close();
    });
    document.body.appendChild(buyut);
    return buyut;
  }
  Array.prototype.slice.call(document.querySelectorAll("a[data-buyut]")).forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      if (!window.HTMLDialogElement) return;
      e.preventDefault();
      var d = pencere();
      var img = d.querySelector("img");
      img.src = a.getAttribute("href");
      var resim = a.querySelector("img");
      img.alt = resim ? resim.alt : "";
      d.showModal();
      d.querySelector(".kapat").focus();
    });
  });
})();
