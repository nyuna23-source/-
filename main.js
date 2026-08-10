/* ============================================================================
   main.js
   전국 간호학과 입결 비교 사이트 - 인터랙션 로직
============================================================================ */

(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     상태(State)
  ------------------------------------------------------------------------ */
  const state = {
    search: "",
    admissionType: "all",   // all | gyogwa | jonghap | jeongsi
    region: "all",          // all | 수도권 | 지방
    sort: "name",           // name | cutBest | competition
    view: "grid",           // grid | table
    favorites: new Set(loadFavorites()),
    compareSelected: new Set()
  };

  const LATEST_YEAR = "2026";
  const PREV_YEARS = ["2024", "2025", "2026"];

  /* ------------------------------------------------------------------------
     LocalStorage 유틸
  ------------------------------------------------------------------------ */
  function loadFavorites() {
    try {
      const raw = localStorage.getItem("nursing_helper_favorites");
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }
  function saveFavorites() {
    localStorage.setItem("nursing_helper_favorites", JSON.stringify([...state.favorites]));
  }

  /* ------------------------------------------------------------------------
     보조 함수: 대학의 대표 수치 계산
  ------------------------------------------------------------------------ */
  function getUni(id) { return universities.find(u => u.id === id); }

  function primaryGradeCut9(uni, typeKey) {
    // typeKey가 jeongsi면 등급이 아니라 백분위이므로 null
    if (typeKey === "jeongsi") return null;
    const type = uni.admission[typeKey === "all" ? "gyogwa" : typeKey];
    return type ? type.years[LATEST_YEAR] : null;
  }
  function primaryPercentile(uni) {
    return uni.admission.jeongsi.years[LATEST_YEAR];
  }
  function primaryCompetition(uni, typeKey) {
    const key = (typeKey === "all") ? "gyogwa" : typeKey;
    const type = uni.admission[key];
    return type ? parseFloat(type.competitionRate) : 0;
  }

  /* ------------------------------------------------------------------------
     필터링 + 정렬
  ------------------------------------------------------------------------ */
  function getFilteredSorted() {
    let list = universities.filter(u => {
      // 검색어: 대학명 또는 지역
      const q = state.search.trim();
      if (q && !(u.name.includes(q) || u.region.includes(q))) return false;
      // 지역 필터
      if (state.region !== "all" && u.regionGroup !== state.region) return false;
      return true;
    });

    list.sort((a, b) => {
      if (state.sort === "name") {
        return a.name.localeCompare(b.name, "ko");
      }
      if (state.sort === "cutBest") {
        // 입결이 "높다" = 커트라인이 우수(등급 낮을수록/백분위 높을수록 좋음)
        // 정시 필터일 때는 백분위 내림차순, 그 외에는 등급 오름차순
        if (state.admissionType === "jeongsi") {
          return primaryPercentile(b) - primaryPercentile(a);
        }
        const ga = primaryGradeCut9(a, state.admissionType);
        const gb = primaryGradeCut9(b, state.admissionType);
        return (ga ?? 99) - (gb ?? 99);
      }
      if (state.sort === "competition") {
        return primaryCompetition(b, state.admissionType) - primaryCompetition(a, state.admissionType);
      }
      return 0;
    });

    return list;
  }

  /* ------------------------------------------------------------------------
     9등급 -> 5등급 이중 배지 HTML
  ------------------------------------------------------------------------ */
  function gradeEcgBadge(grade9) {
    if (grade9 == null) {
      return `<div class="grade-ecg-badge"><div class="g9"><span class="g-num">-</span></div></div>`;
    }
    const grade5 = convertNineToFiveGrade(grade9);
    return `
      <div class="grade-ecg-badge">
        <div class="g9">
          <div class="g-num">${grade9.toFixed(2)}</div>
          <div class="g-cap">9등급제</div>
        </div>
        <div class="grade-ecg-connector">
          <svg viewBox="0 0 34 22"><path d="M0,11 L10,11 L14,3 L18,19 L22,11 L34,11" /></svg>
        </div>
        <div class="g5">
          <div class="g-num">${grade5.toFixed(2)}</div>
          <div class="g-cap">5등급 환산(추정)</div>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------------
     카드 렌더링
  ------------------------------------------------------------------------ */
  function tagChip(text, cls) {
    return `<span class="tag ${cls || ""}">${text}</span>`;
  }

  function renderCard(uni) {
    const gyogwa9 = uni.admission.gyogwa.years[LATEST_YEAR];
    const percentile = uni.admission.jeongsi.years[LATEST_YEAR];
    const isFav = state.favorites.has(uni.id);
    const initials = uni.name.slice(0, 2);

    const tagHtml = uni.tags.map(t => {
      let cls = "";
      if (t.includes("자대병원")) cls = "tag-hospital";
      if (t.includes("국립")) cls = "tag-national";
      return tagChip(t, cls);
    }).join("");

    return `
      <article class="uni-card" data-id="${uni.id}" tabindex="0" role="button" aria-label="${uni.name} 상세보기">
        <div class="uni-card-top">
          <div style="display:flex; gap:12px;">
            <div class="uni-card-id" style="background:${uni.logoColor}">${initials}</div>
            <div>
              <div class="uni-card-name">${uni.name}</div>
              <div class="uni-card-region"><i class="fa-solid fa-location-dot"></i>${uni.region} · ${uni.type}</div>
            </div>
          </div>
          <button class="fav-btn ${isFav ? "active" : ""}" data-fav-id="${uni.id}" aria-label="찜하기">
            <i class="fa-${isFav ? "solid" : "regular"} fa-heart"></i>
          </button>
        </div>

        <div class="uni-card-tags">${tagHtml}</div>

        <div class="grade-badges">
          <div class="grade-row-label"><i class="fa-solid fa-book"></i> 수시 학생부교과 70%cut (${LATEST_YEAR}학년도)</div>
          ${gradeEcgBadge(gyogwa9)}
        </div>

        <div class="uni-card-metrics">
          <div class="metric-box">
            <div class="metric-label">정시 백분위</div>
            <div class="metric-value">${percentile.toFixed(1)}</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">교과 경쟁률</div>
            <div class="metric-value">${uni.admission.gyogwa.competitionRate}</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">교과 모집인원</div>
            <div class="metric-value">${uni.admission.gyogwa.recruitCount}명</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">정시 모집인원</div>
            <div class="metric-value">${uni.admission.jeongsi.recruitCount}명</div>
          </div>
        </div>

        <div class="uni-card-footer">
          <span>3개년 추이 · 교과반영기준 보기</span>
          <i class="fa-solid fa-chevron-right"></i>
        </div>
      </article>`;
  }

  function renderCardGrid(list) {
    const grid = document.getElementById("cardGrid");
    grid.innerHTML = list.map(renderCard).join("");
    grid.querySelectorAll(".uni-card").forEach(card => {
      card.addEventListener("click", (e) => {
        if (e.target.closest(".fav-btn")) return;
        openDetailModal(Number(card.dataset.id));
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter") openDetailModal(Number(card.dataset.id));
      });
    });
    grid.querySelectorAll(".fav-btn").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(Number(btn.dataset.favId));
      });
    });
  }

  /* ------------------------------------------------------------------------
     테이블 렌더링
  ------------------------------------------------------------------------ */
  function renderTable(list) {
    const tbody = document.getElementById("dataTableBody");
    tbody.innerHTML = list.map(u => {
      const isFav = state.favorites.has(u.id);
      const g9 = u.admission.gyogwa.years[LATEST_YEAR];
      const g5 = convertNineToFiveGrade(g9);
      return `
        <tr data-id="${u.id}">
          <td><button class="fav-btn ${isFav ? "active" : ""}" data-fav-id="${u.id}">
            <i class="fa-${isFav ? "solid" : "regular"} fa-heart"></i></button></td>
          <td><strong>${u.name}</strong></td>
          <td>${u.region}</td>
          <td>${u.type}</td>
          <td>${g9.toFixed(2)}등급 <span style="color:var(--text-faint)">(5등급환산 ${g5.toFixed(2)})</span></td>
          <td>${u.admission.jeongsi.years[LATEST_YEAR].toFixed(1)}%ile</td>
          <td>${u.admission.gyogwa.competitionRate}</td>
          <td>${u.admission.gyogwa.recruitCount}명</td>
        </tr>`;
    }).join("");

    tbody.querySelectorAll("tr").forEach(row => {
      row.addEventListener("click", (e) => {
        if (e.target.closest(".fav-btn")) return;
        openDetailModal(Number(row.dataset.id));
      });
    });
    tbody.querySelectorAll(".fav-btn").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(Number(btn.dataset.favId));
      });
    });
  }

  /* ------------------------------------------------------------------------
     리스트 전체 렌더 (검색/필터/정렬/뷰 반영)
  ------------------------------------------------------------------------ */
  function renderList() {
    const list = getFilteredSorted();
    document.getElementById("resultCount").textContent = `${list.length}개 대학`;
    document.getElementById("emptyState").hidden = list.length !== 0;

    const gridEl = document.getElementById("cardGrid");
    const tableEl = document.getElementById("dataTable");

    if (state.view === "grid") {
      gridEl.hidden = false; tableEl.hidden = true;
      renderCardGrid(list);
    } else {
      gridEl.hidden = true; tableEl.hidden = false;
      renderTable(list);
    }
  }

  /* ------------------------------------------------------------------------
     찜하기(즐겨찾기)
  ------------------------------------------------------------------------ */
  function toggleFavorite(id) {
    if (state.favorites.has(id)) {
      state.favorites.delete(id);
      state.compareSelected.delete(id);
    } else {
      state.favorites.add(id);
    }
    saveFavorites();
    renderList();
    renderFavoritesBar();
  }

  function renderFavoritesBar() {
    const bar = document.getElementById("favoritesBar");
    const chipsWrap = document.getElementById("favoritesChips");
    const badge = document.getElementById("favCountBadge");
    badge.textContent = state.favorites.size;

    if (state.favorites.size === 0) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;

    chipsWrap.innerHTML = [...state.favorites].map(id => {
      const u = getUni(id);
      const checked = state.compareSelected.has(id) ? "checked" : "";
      return `
        <label class="fav-chip">
          <input type="checkbox" data-compare-id="${id}" ${checked}>
          ${u.name}
          <button data-remove-fav="${id}" aria-label="찜 해제"><i class="fa-solid fa-xmark"></i></button>
        </label>`;
    }).join("");

    chipsWrap.querySelectorAll("[data-compare-id]").forEach(cb => {
      cb.addEventListener("change", () => {
        const id = Number(cb.dataset.compareId);
        if (cb.checked) {
          if (state.compareSelected.size >= 3) {
            cb.checked = false;
            alert("최대 3개 대학까지 비교할 수 있어요.");
            return;
          }
          state.compareSelected.add(id);
        } else {
          state.compareSelected.delete(id);
        }
        updateCompareBtn();
      });
    });
    chipsWrap.querySelectorAll("[data-remove-fav]").forEach(btn => {
      btn.addEventListener("click", () => toggleFavorite(Number(btn.dataset.removeFav)));
    });

    updateCompareBtn();
  }

  function updateCompareBtn() {
    const btn = document.getElementById("compareBtn");
    const count = state.compareSelected.size;
    document.getElementById("compareSelCount").textContent = count;
    btn.disabled = count < 2;
  }

  /* ------------------------------------------------------------------------
     상세 모달 + Chart.js 3개년 추이
  ------------------------------------------------------------------------ */
  let gyogwaChartInstance = null;
  let jeongsiChartInstance = null;

  function admissionTypeCardHTML(type, isGrade) {
    const latestVal = type.years[LATEST_YEAR];
    const displayVal = isGrade
      ? `${latestVal.toFixed(2)}등급 <span style="color:var(--text-faint); font-size:0.72rem;">(5등급 ${convertNineToFiveGrade(latestVal).toFixed(2)})</span>`
      : `${latestVal.toFixed(1)}%ile`;
    return `
      <div class="admission-type-card">
        <div class="at-name">${type.label}</div>
        <div class="g-num" style="font-size:1.1rem;">${displayVal}</div>
        <div class="at-recruit">모집 ${type.recruitCount}명 · 경쟁률 ${type.competitionRate}</div>
      </div>`;
  }

  function openDetailModal(id) {
    const uni = getUni(id);
    const modal = document.getElementById("detailModal");
    const body = document.getElementById("modalBody");
    const initials = uni.name.slice(0, 2);

    body.innerHTML = `
      <div class="modal-header">
        <div class="modal-uni-id" style="background:${uni.logoColor}">${initials}</div>
        <div>
          <h2>${uni.name}</h2>
          <div class="modal-sub"><i class="fa-solid fa-location-dot"></i> ${uni.region} · ${uni.type} 간호학과</div>
        </div>
      </div>
      <div class="modal-tags">${uni.tags.map(t => tagChip(t, t.includes("자대병원") ? "tag-hospital" : (t.includes("국립") ? "tag-national" : ""))).join("")}</div>

      <div class="modal-section">
        <div class="modal-section-title"><i class="fa-solid fa-list-check"></i> 2026학년도 전형별 요약 (9등급제 · 5등급 환산 병기)</div>
        <div class="admission-type-cards">
          ${admissionTypeCardHTML(uni.admission.gyogwa, true)}
          ${admissionTypeCardHTML(uni.admission.jonghap, true)}
          ${admissionTypeCardHTML(uni.admission.jeongsi, false)}
        </div>
      </div>

      <div class="modal-section">
        <div class="modal-section-title"><i class="fa-solid fa-chart-line"></i> 수시 학생부교과 3개년 등급 추이 (9등급제 vs 5등급 환산)</div>
        <div class="chart-wrap">
          <div class="chart-canvas-box"><canvas id="gyogwaChart"></canvas></div>
          <div class="chart-legend-note">※ 5등급 환산은 2028학년도 적용 등급비율(10/34/66/90/100%) 기준 통계적 추정치입니다.</div>
        </div>
      </div>

      <div class="modal-section">
        <div class="modal-section-title"><i class="fa-solid fa-chart-line"></i> 정시 수능 3개년 백분위 추이</div>
        <div class="chart-wrap">
          <div class="chart-canvas-box"><canvas id="jeongsiChart"></canvas></div>
        </div>
      </div>

      <div class="modal-section">
        <div class="modal-section-title"><i class="fa-solid fa-book-open"></i> 교과 반영 기준</div>
        <div class="subject-ratio-inline" id="modalSubjectRatio"></div>
        <p style="font-size:0.83rem; color:var(--text-sub); margin-top:12px;"><strong>반영 방법:</strong> ${uni.subjectReflection.method}</p>
        <p style="font-size:0.83rem; color:var(--text-sub); margin-top:6px;"><strong>비고:</strong> ${uni.subjectReflection.note}</p>
      </div>

      <div class="modal-footer-links">
        <a class="modal-link-btn primary" href="${uni.adigaUrl}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> 대학어디가에서 실제 입결 확인</a>
        <button class="modal-link-btn" id="modalFavToggle"><i class="fa-${state.favorites.has(uni.id) ? "solid" : "regular"} fa-heart"></i> ${state.favorites.has(uni.id) ? "찜 해제" : "찜하기"}</button>
      </div>
    `;

    // 교과 반영 비율 바 렌더
    const ratioWrap = document.getElementById("modalSubjectRatio");
    ratioWrap.innerHTML = Object.entries(uni.subjectReflection.ratio).map(([subj, pct]) => `
      <div class="ratio-bar-row">
        <div class="ratio-bar-label">${subj}</div>
        <div class="ratio-bar-track"><div class="ratio-bar-fill" style="width:${pct}%"></div></div>
        <div class="ratio-bar-pct">${pct}%</div>
      </div>`).join("");

    document.getElementById("modalFavToggle").addEventListener("click", () => {
      toggleFavorite(uni.id);
      openDetailModal(uni.id); // 상태 반영 위해 리렌더
    });

    modal.hidden = false;
    document.body.style.overflow = "hidden";

    // 차트 렌더 (기존 인스턴스 정리)
    if (gyogwaChartInstance) gyogwaChartInstance.destroy();
    if (jeongsiChartInstance) jeongsiChartInstance.destroy();

    const g9Data = PREV_YEARS.map(y => uni.admission.gyogwa.years[y]);
    const g5Data = g9Data.map(v => convertNineToFiveGrade(v));

    gyogwaChartInstance = new Chart(document.getElementById("gyogwaChart"), {
      type: "line",
      data: {
        labels: PREV_YEARS.map(y => y + "학년도"),
        datasets: [
          {
            label: "9등급제 70%cut",
            data: g9Data,
            borderColor: "#2C7DA0",
            backgroundColor: "#2C7DA0",
            yAxisID: "y9",
            tension: 0.35,
            pointRadius: 4
          },
          {
            label: "5등급 환산(추정)",
            data: g5Data,
            borderColor: "#4FB6A0",
            backgroundColor: "#4FB6A0",
            yAxisID: "y5",
            borderDash: [5, 4],
            tension: 0.35,
            pointRadius: 4
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 11 } } } },
        scales: {
          y9: { reverse: true, min: 1, max: 5, position: "left", title: { display: true, text: "9등급제", font: { size: 10 } } },
          y5: { reverse: true, min: 1, max: 5, position: "right", grid: { drawOnChartArea: false }, title: { display: true, text: "5등급 환산", font: { size: 10 } } }
        }
      }
    });

    const jData = PREV_YEARS.map(y => uni.admission.jeongsi.years[y]);
    jeongsiChartInstance = new Chart(document.getElementById("jeongsiChart"), {
      type: "line",
      data: {
        labels: PREV_YEARS.map(y => y + "학년도"),
        datasets: [{
          label: "정시 백분위",
          data: jData,
          borderColor: "#E8767E",
          backgroundColor: "rgba(232,118,126,0.12)",
          fill: true,
          tension: 0.35,
          pointRadius: 4
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { min: 70, max: 100, title: { display: true, text: "백분위(%ile)", font: { size: 10 } } } }
      }
    });
  }

  function closeDetailModal() {
    document.getElementById("detailModal").hidden = true;
    document.body.style.overflow = "";
  }

  /* ------------------------------------------------------------------------
     비교 모달
  ------------------------------------------------------------------------ */
  function openCompareModal() {
    const ids = [...state.compareSelected];
    if (ids.length < 2) return;
    const unis = ids.map(getUni);
    const body = document.getElementById("compareModalBody");

    const rows = [
      { label: "지역", get: u => `${u.region} (${u.regionGroup})` },
      { label: "국공립/사립", get: u => u.type },
      { label: "자대병원", get: u => u.hasHospital ? "보유" : "-" },
      { label: "수시교과 70%cut", get: u => {
        const g9 = u.admission.gyogwa.years[LATEST_YEAR];
        return `${g9.toFixed(2)}등급 <span style="color:var(--text-faint)">(5등급 ${convertNineToFiveGrade(g9).toFixed(2)})</span>`;
      }},
      { label: "수시교과 경쟁률", get: u => u.admission.gyogwa.competitionRate },
      { label: "학생부종합 70%cut", get: u => {
        const g9 = u.admission.jonghap.years[LATEST_YEAR];
        return `${g9.toFixed(2)}등급 <span style="color:var(--text-faint)">(5등급 ${convertNineToFiveGrade(g9).toFixed(2)})</span>`;
      }},
      { label: "정시 백분위", get: u => `${u.admission.jeongsi.years[LATEST_YEAR].toFixed(1)}%ile` },
      { label: "정시 경쟁률", get: u => u.admission.jeongsi.competitionRate },
      { label: "국어 반영비율", get: u => `${u.subjectReflection.ratio["국어"] ?? "-"}%` },
      { label: "수학 반영비율", get: u => `${u.subjectReflection.ratio["수학"] ?? "-"}%` },
      { label: "영어 반영비율", get: u => `${u.subjectReflection.ratio["영어"] ?? "-"}%` },
      { label: "탐구 반영비율", get: u => `${u.subjectReflection.ratio["탐구"] ?? "-"}%` },
    ];

    body.innerHTML = `
      <div class="modal-header" style="margin-bottom:20px;">
        <div class="modal-uni-id" style="background:var(--coral)"><i class="fa-solid fa-scale-balanced"></i></div>
        <div>
          <h2>대학 비교하기</h2>
          <div class="modal-sub">찜한 대학 중 선택한 ${unis.length}개교를 비교합니다</div>
        </div>
      </div>
      <div style="overflow-x:auto;">
        <table class="compare-table">
          <thead><tr><th></th>${unis.map(u => `<th style="color:var(--navy-deep); font-size:0.95rem;">${u.name}</th>`).join("")}</tr></thead>
          <tbody>
            ${rows.map(r => `<tr><td class="metric-name">${r.label}</td>${unis.map(u => `<td>${r.get(u)}</td>`).join("")}</tr>`).join("")}
          </tbody>
        </table>
      </div>
      <p style="font-size:0.76rem; color:var(--text-faint); margin-top:16px;">
        ※ 등급·백분위 수치는 예시/추정 데이터입니다. 실제 지원 전 대학어디가 및 각 대학 공식 자료로 재확인하세요.
      </p>
    `;

    document.getElementById("compareModal").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeCompareModal() {
    document.getElementById("compareModal").hidden = true;
    document.body.style.overflow = "";
  }

  /* ------------------------------------------------------------------------
     Hero 통계 카드
  ------------------------------------------------------------------------ */
  function renderHeroStats() {
    const n = universities.length;
    const avgGyogwa = (universities.reduce((s, u) => s + u.admission.gyogwa.years[LATEST_YEAR], 0) / n).toFixed(2);
    const avgJeongsi = (universities.reduce((s, u) => s + u.admission.jeongsi.years[LATEST_YEAR], 0) / n).toFixed(1);
    const avgGyogwa5 = convertNineToFiveGrade(parseFloat(avgGyogwa)).toFixed(2);

    document.getElementById("heroStats").innerHTML = `
      <div class="stat-card">
        <div class="stat-icon"><i class="fa-solid fa-hospital"></i></div>
        <div class="stat-value">${n}개교</div>
        <div class="stat-label">등록된 전국 간호학과 보유 대학</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="fa-solid fa-book"></i></div>
        <div class="stat-value">${avgGyogwa}등급</div>
        <div class="stat-label">평균 수시교과 70%cut (5등급환산 ${avgGyogwa5})</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="fa-solid fa-square-poll-vertical"></i></div>
        <div class="stat-value">${avgJeongsi}%ile</div>
        <div class="stat-label">평균 정시 백분위 (${LATEST_YEAR}학년도)</div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     교과 반영 기준 섹션
  ------------------------------------------------------------------------ */
  function renderReflectSection() {
    const select = document.getElementById("reflectUniSelect");
    select.innerHTML = universities.map(u => `<option value="${u.id}">${u.name}</option>`).join("");
    select.addEventListener("change", () => renderReflectDetail(Number(select.value)));
    renderReflectDetail(universities[0].id);
  }

  function renderReflectDetail(id) {
    const u = getUni(id);
    const sr = u.subjectReflection;
    const wrap = document.getElementById("reflectDetail");
    wrap.innerHTML = `
      <div class="reflect-ratio-bars">
        ${Object.entries(sr.ratio).map(([subj, pct]) => `
          <div class="ratio-bar-row">
            <div class="ratio-bar-label">${subj}</div>
            <div class="ratio-bar-track"><div class="ratio-bar-fill" style="width:${pct}%"></div></div>
            <div class="ratio-bar-pct">${pct}%</div>
          </div>`).join("")}
      </div>
      <div class="reflect-info-list">
        <div class="reflect-info-item">
          <div class="ri-label">반영 과목</div>
          <div class="reflect-subjects">${sr.subjects.map(s => tagChip(s)).join("")}</div>
        </div>
        <div class="reflect-info-item">
          <div class="ri-label">반영 방법</div>
          <div class="ri-value">${sr.method}</div>
        </div>
        <div class="reflect-info-item">
          <div class="ri-label">비고</div>
          <div class="ri-value">${sr.note}</div>
        </div>
        <div class="reflect-info-item">
          <div class="ri-label">최신 수시교과 70%cut</div>
          <div class="ri-value">${u.admission.gyogwa.years[LATEST_YEAR].toFixed(2)}등급
            <span style="color:var(--text-faint)">(5등급 환산 ${convertNineToFiveGrade(u.admission.gyogwa.years[LATEST_YEAR]).toFixed(2)})</span>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     이벤트 바인딩
  ------------------------------------------------------------------------ */
  function bindEvents() {
    // 검색
    document.getElementById("headerSearch").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderList();
    });

    // 전형/지역 칩 필터
    document.querySelectorAll(".chip-group").forEach(group => {
      const filterKey = group.dataset.filter;
      group.querySelectorAll(".chip").forEach(chip => {
        chip.addEventListener("click", () => {
          group.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
          chip.classList.add("active");
          state[filterKey] = chip.dataset.value;
          renderList();
        });
      });
    });

    // 정렬
    document.getElementById("sortSelect").addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderList();
    });

    // 뷰 토글
    document.querySelectorAll(".view-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".view-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.view = btn.dataset.view;
        renderList();
      });
    });

    // 내비게이션 스크롤
    document.querySelectorAll("[data-scroll]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelector(btn.dataset.scroll)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // 찜한 대학 바로가기
    document.getElementById("openFavoritesBtn").addEventListener("click", () => {
      document.getElementById("favoritesBar").scrollIntoView({ behavior: "smooth", block: "center" });
    });

    // 배너 닫기
    document.getElementById("closeBanner").addEventListener("click", () => {
      document.getElementById("accuracyBanner").style.display = "none";
    });

    // 모달 닫기
    document.getElementById("modalClose").addEventListener("click", closeDetailModal);
    document.getElementById("detailModal").addEventListener("click", (e) => {
      if (e.target.id === "detailModal") closeDetailModal();
    });
    document.getElementById("compareModalClose").addEventListener("click", closeCompareModal);
    document.getElementById("compareModal").addEventListener("click", (e) => {
      if (e.target.id === "compareModal") closeCompareModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { closeDetailModal(); closeCompareModal(); }
    });

    // 비교하기 버튼
    document.getElementById("compareBtn").addEventListener("click", openCompareModal);
  }

  /* ------------------------------------------------------------------------
     초기화
  ------------------------------------------------------------------------ */
  function init() {
    renderHeroStats();
    renderList();
    renderFavoritesBar();
    renderReflectSection();
    bindEvents();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
