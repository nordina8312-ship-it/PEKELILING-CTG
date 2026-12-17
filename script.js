document.addEventListener("DOMContentLoaded", () => {
  /* ---------------- Navigation & Print ---------------- */
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("mainNav");
  const printBtn = document.getElementById("printBtn");

  if (navToggle && mainNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }

  /* ---------------- Category Tabs ---------------- */
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  function activateTab(tabKey) {
    tabButtons.forEach((btn) => {
      const isActive = btn.dataset.tab === tabKey;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    tabPanels.forEach((panel) => {
      const isMatch = panel.id === `panel-${tabKey}`;
      panel.classList.toggle("active", isMatch);
      panel.hidden = !isMatch;
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));
  });

  /* ---------------- Calculator / Wizard Mode Switch ---------------- */
  const modeButtons = document.querySelectorAll(".mode-btn");
  const modeCalculator = document.getElementById("modeCalculator");
  const modeWizard = document.getElementById("modeWizard");

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      modeButtons.forEach((b) => {
        const active = b.dataset.mode === mode;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      modeCalculator.hidden = mode !== "calculator";
      modeWizard.hidden = mode !== "wizard";
    });
  });

  /* ---------------- Mode 1: Kalkulator CTG Biasa (SR.5.1.3) ---------------- */
  const ctgCalcForm = document.getElementById("ctgCalcForm");
  const calcInputType = document.getElementById("calcInputType");
  const dateInputsGroup = document.getElementById("dateInputsGroup");
  const manualInputsGroup = document.getElementById("manualInputsGroup");
  const calcResultPanel = document.getElementById("calcResultPanel");
  const resetCalcBtn = document.getElementById("resetCalcBtn");

  function toggleCalcInputType() {
    const isDates = calcInputType.value === "dates";
    dateInputsGroup.hidden = !isDates;
    manualInputsGroup.hidden = isDates;
  }

  calcInputType.addEventListener("change", () => {
    toggleCalcInputType();
    runCtgCalculation();
  });

  function runCtgCalculation() {
    const mode = calcInputType.value;
    const nonQualifyingDays = Math.max(0, Number(document.getElementById("nonQualifyingDays").value) || 0);
    const previousCtgUsed = Math.min(360, Math.max(0, Number(document.getElementById("previousCtgUsed").value) || 0));
    const annualLeaveBalance = Math.max(0, Number(document.getElementById("annualLeaveBalance").value) || 0);
    const requestedDays = Math.max(1, Number(document.getElementById("requestedDays").value) || 0);

    let totalServiceDays = 0;
    let dateError = "";

    if (mode === "dates") {
      const startVal = document.getElementById("startDate").value;
      const leaveVal = document.getElementById("leaveStartDate").value;
      if (!startVal || !leaveVal) {
        dateError = "Sila masukkan tarikh mula berkhidmat dan tarikh cadangan mula cuti yang sah.";
      } else {
        const startD = new Date(startVal);
        const leaveD = new Date(leaveVal);
        if (leaveD <= startD) {
          dateError = "Tarikh cadangan mula CTG mestilah selepas tarikh mula berkhidmat.";
        } else {
          totalServiceDays = Math.floor((leaveD - startD) / (1000 * 60 * 60 * 24));
        }
      }
    } else {
      const years = Math.max(0, Number(document.getElementById("serviceYears").value) || 0);
      const months = Math.max(0, Number(document.getElementById("serviceMonths").value) || 0);
      totalServiceDays = Math.round(years * 365 + months * 30.4375);
    }

    if (dateError) {
      calcResultPanel.innerHTML = `
        <div class="status-banner ineligible">
          <span class="status-kicker">Ralat Input</span>
          <span class="status-title">${dateError}</span>
        </div>`;
      return;
    }

    const qualifyingDays = Math.max(0, totalServiceDays - nonQualifyingDays);
    const qualifyingYearsApprox = (qualifyingDays / 365).toFixed(2);
    const meetsSixMonths = qualifyingDays >= 180; // ~6 bulan perkhidmatan melayakkan

    // Formula SR.5.1.3: (Tempoh Perkhidmatan Melayakkan dalam hari / 365) * 30 hari
    const rawEarnedDays = (qualifyingDays / 365) * 30;
    const earnedRounded = Math.floor(rawEarnedDays);
    const maxLifetimeRemaining = Math.max(0, 360 - previousCtgUsed);
    const eligibleAvailableDays = meetsSixMonths ? Math.min(earnedRounded, maxLifetimeRemaining) : 0;

    let statusClass = "eligible";
    let statusKicker = "Keputusan Semakan (Ceraian SR.5.1.3)";
    let statusTitle = "Layak Dipertimbangkan Untuk Tempoh Dipohon";
    const notes = [];

    if (!meetsSixMonths) {
      statusClass = "ineligible";
      statusTitle = "Tidak Layak — Tempoh Perkhidmatan Kurang Daripada 6 Bulan";
      notes.push("Pegawai perlu mempunyai sekurang-kurangnya <strong>6 bulan perkhidmatan yang melayakkan</strong> secara terus-menerus sebelum layak memohon CTG Biasa.");
    } else if (eligibleAvailableDays <= 0) {
      statusClass = "ineligible";
      statusTitle = "Tidak Layak — Had Maksimum 360 Hari Telah Digunakan";
      notes.push("Jumlah terkumpul CTG Biasa anda sepanjang perkhidmatan telah mencapai had maksimum <strong>360 hari</strong>.");
    } else {
      if (requestedDays > eligibleAvailableDays) {
        statusClass = "conditional";
        statusTitle = `Tempoh Dipohon (${requestedDays} hari) Melebihi Baki Layak (${eligibleAvailableDays} hari)`;
        notes.push(`Anda hanya layak dipertimbangkan sehingga maksimum <strong>${eligibleAvailableDays} hari</strong> pada masa ini.`);
      }
      if (annualLeaveBalance > 0) {
        statusClass = "conditional";
        if (requestedDays <= eligibleAvailableDays) {
          statusTitle = "Layak Dengan Syarat — Habiskan Cuti Rehat Terlebih Dahulu";
        }
        notes.push(`Anda masih mempunyai baki <strong>${annualLeaveBalance} hari Cuti Rehat</strong>. Mengikut Perintah Am 14 Bab C &amp; SR.5.1.3, semua Cuti Rehat berkelayakan wajib dihabiskan sebelum mengambil CTG.`);
      } else if (requestedDays <= eligibleAvailableDays) {
        notes.push("Syarat perkhidmatan minimum 6 bulan dan syarat menghabiskan Cuti Rehat telah dipenuhi.");
      }
    }

    notes.push(`Kiraan formula: (${qualifyingDays} hari &divide; 365) &times; 30 = <strong>${rawEarnedDays.toFixed(1)} hari</strong> (digunakan ${earnedRounded} hari penuh).`);
    notes.push("Kelulusan muktamad adalah tertakluk kepada pertimbangan Ketua Jabatan dan kepentingan perkhidmatan.");

    calcResultPanel.innerHTML = `
      <div class="status-banner ${statusClass}">
        <span class="status-kicker">${statusKicker}</span>
        <span class="status-title">${statusTitle}</span>
      </div>

      <div class="metrics-grid">
        <div class="metric-tile">
          <span>Perkhidmatan Melayakkan</span>
          <strong>${qualifyingDays.toLocaleString("ms-MY")} hari</strong>
          <small style="color:var(--slate-500)">(~${qualifyingYearsApprox} tahun)</small>
        </div>
        <div class="metric-tile">
          <span>Kelayakan Terkumpul (Formula)</span>
          <strong>${earnedRounded} hari</strong>
          <small style="color:var(--slate-500)">Kadar 30 hari / tahun</small>
        </div>
        <div class="metric-tile">
          <span>Baki Siling 360 Hari</span>
          <strong>${maxLifetimeRemaining} hari</strong>
          <small style="color:var(--slate-500)">Telah guna: ${previousCtgUsed} hari</small>
        </div>
        <div class="metric-tile">
          <span>Maksimum Boleh Dimohon Kini</span>
          <strong style="color:var(--emerald-700)">${eligibleAvailableDays} hari</strong>
          <small style="color:var(--slate-500)">Dimohon: ${requestedDays} hari</small>
        </div>
      </div>

      <div>
        <h4 style="font-size:0.92rem; margin-bottom:0.45rem;">Ulasan &amp; Tindakan Pegawai:</h4>
        <ul class="result-notes">
          ${notes.map((n) => `<li>${n}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  ctgCalcForm.addEventListener("submit", (e) => {
    e.preventDefault();
    runCtgCalculation();
  });

  ctgCalcForm.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("input", runCtgCalculation);
    el.addEventListener("change", runCtgCalculation);
  });

  resetCalcBtn.addEventListener("click", () => {
    calcInputType.value = "dates";
    toggleCalcInputType();
    document.getElementById("startDate").value = "2022-01-01";
    document.getElementById("leaveStartDate").value = "2026-12-17";
    document.getElementById("serviceYears").value = 4;
    document.getElementById("serviceMonths").value = 6;
    document.getElementById("nonQualifyingDays").value = 0;
    document.getElementById("previousCtgUsed").value = 0;
    document.getElementById("annualLeaveBalance").value = 0;
    document.getElementById("requestedDays").value = 60;
    runCtgCalculation();
  });

  /* ---------------- Mode 2: Wizard Semakan Kelayakan ---------------- */
  const eligibilityWizardForm = document.getElementById("eligibilityWizardForm");
  const wizCategory = document.getElementById("wizCategory");
  const wizServiceGroup = document.getElementById("wizServiceGroup");
  const wizLeaveClearGroup = document.getElementById("wizLeaveClearGroup");
  const wizSpouseGroup = document.getElementById("wizSpouseGroup");
  const wizSpouseAgencyGroup = document.getElementById("wizSpouseAgencyGroup");
  const wizGenderGroup = document.getElementById("wizGenderGroup");
  const wizChildAgeGroup = document.getElementById("wizChildAgeGroup");
  const wizardResultPanel = document.getElementById("wizardResultPanel");

  function syncWizardFields() {
    const cat = wizCategory.value;
    wizServiceGroup.hidden = cat !== "sr513";
    wizLeaveClearGroup.hidden = cat !== "sr513";
    wizSpouseGroup.hidden = cat !== "sr514";
    wizSpouseAgencyGroup.hidden = cat !== "sr514";
    wizGenderGroup.hidden = !(cat === "sr522_birth" || cat === "sr522_nobirth");
    wizChildAgeGroup.hidden = cat !== "sr522_nobirth";
  }

  function runWizardCheck() {
    const cat = wizCategory.value;
    const appointment = document.getElementById("wizAppointment").value;
    const serviceMonths = Number(document.getElementById("wizServiceMonths").value) || 0;
    const leaveCleared = document.getElementById("wizLeaveCleared").value;
    const spouseDuration = document.getElementById("wizSpouseDuration").value;
    const spouseAgency = document.getElementById("wizSpouseAgency").value;
    const gender = document.getElementById("wizGender").value;
    const childAge = Number(document.getElementById("wizChildAge").value) || 0;

    let statusClass = "eligible";
    let statusTitle = "Layak Dipertimbangkan";
    let refCeraian = "";
    let maxDuration = "";
    let authority = "Ketua Jabatan";
    const notes = [];

    if (cat === "sr513") {
      refCeraian = "Perintah Am 14 Bab C & MyPPSM SR.5.1.3";
      maxDuration = "30 hari / tahun perkhidmatan (Maks. 360 hari)";
      if (appointment === "kontrak") {
        statusClass = "conditional";
        statusTitle = "Tertakluk Kepada Syarat Kontrak Perkhidmatan";
        notes.push("Kemudahan CTG di bawah PA 14 Bab C / SR.5.1.3 terpakai kepada pegawai Perkhidmatan Awam Persekutuan lantikan tetap; pegawai kontrak tertakluk kepada terma perjanjian kontrak dan peraturan semasa.");
      }
      if (serviceMonths < 6) {
        statusClass = "ineligible";
        statusTitle = "Tidak Layak — Perkhidmatan Kurang 6 Bulan";
        notes.push("Syarat minimum memerlukan sekurang-kurangnya <strong>6 bulan perkhidmatan yang melayakkan</strong> secara terus-menerus.");
      } else {
        notes.push(`Tempoh perkhidmatan (${serviceMonths} bulan) memenuhi syarat minimum 6 bulan.`);
      }
      if (leaveCleared === "tidak" && statusClass !== "ineligible") {
        statusClass = "conditional";
        statusTitle = "Layak Dengan Syarat — Habiskan Cuti Rehat Dahulu";
        notes.push("Pegawai wajib menghabiskan kesemua baki Cuti Rehat yang berkelayakan terlebih dahulu sebelum memohon CTG.");
      }
    } else if (cat === "sr514") {
      refCeraian = "MyPPSM Ceraian SR.5.1.4";
      maxDuration = "Mengikut tempoh pasangan bertugas / berkursus";
      authority = "Ketua Jabatan / Pihak Berkuasa Melulus";
      if (appointment === "kontrak") {
        statusClass = "ineligible";
        statusTitle = "Tidak Layak — Lantikan Kontrak / Sementara / Sangkut";
        notes.push("Ceraian SR.5.1.4 menetapkan pegawai lantikan sementara, kontrak (<em>Contract of Service</em>), atau sangkut <strong>tidak layak</strong> dipertimbangkan kemudahan ini.");
      } else {
        notes.push("Pegawai lantikan tetap (termasuk yang belum disahkan dalam perkhidmatan) layak dipertimbangkan.");
      }
      if (spouseDuration === "lte3") {
        statusClass = "ineligible";
        statusTitle = "Tidak Layak — Tempoh Pasangan 3 Bulan atau Kurang";
        notes.push("Tempoh pasangan bertugas atau berkursus mestilah <strong>melebihi tiga (3) bulan</strong>.");
      }
      if (spouseAgency === "tiada") {
        statusClass = "ineligible";
        statusTitle = "Tidak Layak — Tiada Arahan / Pengesahan Rasmi Agensi";
        notes.push("Pasangan mestilah diarahkan bertugas atau diluluskan berkursus oleh agensi awam atau dilantik/diarahkan oleh agensi swasta/antarabangsa yang sah.");
      }
      if (statusClass === "eligible") {
        notes.push("Pegawai juga tidak tertakluk kepada syarat menunggu 1 tahun bertugas semula untuk permohonan berikutnya.");
      }
    } else if (cat === "sr522_birth") {
      refCeraian = "MyPPSM Ceraian SR.5.2.2 (Bersambung Cuti Bersalin)";
      maxDuration = "Sehingga 5 tahun (1,825 hari) sepanjang perkhidmatan";
      if (gender === "lelaki") {
        statusClass = "ineligible";
        statusTitle = "Tidak Layak — Khusus Untuk Pegawai Wanita Bersalin";
        notes.push("CMA yang bersambung terus daripada Cuti Bersalin terhad kepada <strong>pegawai wanita yang bersalin</strong> sahaja. Pegawai lelaki boleh memohon CMA Tidak Terikat Cuti Bersalin.");
      } else if (appointment === "kontrak") {
        statusClass = "conditional";
        statusTitle = "Tertakluk Kepada Terma Lantikan";
        notes.push("Semak kelayakan cuti tanpa gaji khusus di bawah syarat lantikan kontrak semasa bersama Unit Sumber Manusia jabatan.");
      } else {
        notes.push("Tempoh 1,825 hari merangkumi hari rehat mingguan, hari kelepasan mingguan, dan hari kelepasan am.");
      }
    } else if (cat === "sr522_nobirth") {
      refCeraian = "MyPPSM Ceraian SR.5.2.2 (Tidak Terikat Cuti Bersalin)";
      maxDuration = "Sehingga 1 tahun (365 hari) atau anak umur 5 tahun";
      if (childAge >= 5) {
        statusClass = "ineligible";
        statusTitle = "Tidak Layak — Anak Telah Mencapai Umur 5 Tahun";
        notes.push("CMA tidak terikat Cuti Bersalin hanya dibenarkan sehingga anak mencapai umur <strong>5 tahun</strong> atau maksimum 365 hari, mengikut mana yang terdahulu.");
      } else {
        notes.push(`Terbuka kepada pegawai ${gender === "lelaki" ? "lelaki" : "wanita"}. Bagi pegawai wanita, tempoh ini diambil kira dalam had keseluruhan 1,825 hari.`);
      }
    }

    wizardResultPanel.innerHTML = `
      <div class="status-banner ${statusClass}">
        <span class="status-kicker">Keputusan Penilaian Kelayakan</span>
        <span class="status-title">${statusTitle}</span>
      </div>

      <div class="metrics-grid">
        <div class="metric-tile">
          <span>Rujukan Pekeliling</span>
          <strong style="font-size:0.98rem;">${refCeraian}</strong>
        </div>
        <div class="metric-tile">
          <span>Had Tempoh Cuti</span>
          <strong style="font-size:0.98rem;">${maxDuration}</strong>
        </div>
      </div>

      <div class="metric-tile">
        <span>Kuasa Melulus</span>
        <strong style="font-size:1rem;">${authority}</strong>
      </div>

      <div>
        <h4 style="font-size:0.92rem; margin-bottom:0.45rem;">Butiran Semakan:</h4>
        <ul class="result-notes">
          ${notes.map((n) => `<li>${n}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  wizCategory.addEventListener("change", () => {
    syncWizardFields();
    runWizardCheck();
  });

  eligibilityWizardForm.addEventListener("submit", (e) => {
    e.preventDefault();
    runWizardCheck();
  });

  eligibilityWizardForm.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("change", runWizardCheck);
    el.addEventListener("input", runWizardCheck);
  });

  /* ---------------- Global Search ---------------- */
  const globalSearch = document.getElementById("globalSearch");
  const clearSearch = document.getElementById("clearSearch");
  const searchMeta = document.getElementById("searchMeta");
  const searchableBlocks = document.querySelectorAll(".searchable-block");

  function handleSearch() {
    const query = globalSearch.value.trim().toLowerCase();
    clearSearch.hidden = query.length === 0;

    if (!query) {
      searchableBlocks.forEach((el) => {
        el.classList.remove("search-hidden", "search-match");
      });
      searchMeta.textContent = "Menunjukkan semua peruntukan pekeliling";
      return;
    }

    let matchCount = 0;
    let firstMatchingTab = null;

    searchableBlocks.forEach((el) => {
      const text = el.textContent.toLowerCase();
      const matched = text.includes(query);
      el.classList.toggle("search-match", matched);

      // Keep tab panels hidden via tab state, unless we detect a match inside a tab panel
      const parentPanel = el.closest(".tab-panel");
      if (parentPanel) {
        if (matched) {
          matchCount += 1;
          if (!firstMatchingTab) {
            firstMatchingTab = parentPanel.id.replace("panel-", "");
          }
        }
      } else {
        el.classList.toggle("search-hidden", !matched);
        if (matched) {
          matchCount += 1;
          if (el.tagName === "DETAILS") {
            el.open = true;
          }
        }
      }
    });

    if (firstMatchingTab) {
      activateTab(firstMatchingTab);
    }

    searchMeta.textContent =
      matchCount > 0
        ? `Ditemui ${matchCount} bahagian berkaitan "${globalSearch.value.trim()}"`
        : `Tiada padanan ditemui untuk "${globalSearch.value.trim()}"`;
  }

  globalSearch.addEventListener("input", handleSearch);
  clearSearch.addEventListener("click", () => {
    globalSearch.value = "";
    handleSearch();
    globalSearch.focus();
  });

  // Initial state render
  toggleCalcInputType();
  runCtgCalculation();
  syncWizardFields();
  runWizardCheck();
});
