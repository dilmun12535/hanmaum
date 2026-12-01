<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
    <link rel="icon" type="image/png" href="../../images/logo2.png">
<meta name="viewport" content="width=device-width,initial-scale=1">
  <title>이동서비스 수가·일정 비교</title>
  <link rel="stylesheet" href="style.css">
  <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
  <script defer src="script.js"></script>
</head>
<body>
<main class="wrap">
  <header class="page-head">
    <h1>이동서비스 수가·일정 비교</h1>
    <p>
      첫 번째 파일의 계획시간을 기준으로 계획 수가를 계산하고,
      두 번째 파일의 실제 이용시간·출결·수가와 비교합니다.
      <b>시작/종료시간이 완전히 같을 필요는 없고, 수가 구간이 같은지를 핵심으로 확인합니다.</b>
    </p>
  </header>

  <section class="uploads">
    <div class="card">
      <h2>1. 첫 번째 파일</h2>
      <p>A 일자 / B 시작시간 / C 종료시간 / D 수급자명</p>
      <label class="file">
        <input id="firstFile" type="file" accept=".xlsx,.xls,.xlsm">
        <b>엑셀 파일 선택</b>
        <span id="firstName">선택된 파일 없음</span>
      </label>
      <div id="firstStatus" class="status">대기 중</div>
    </div>

    <div class="card">
      <h2>2. 두 번째 파일</h2>
      <p>이동서비스 예상급여비용 파일 · 여러 시트 전체 분석</p>
      <label class="file">
        <input id="secondFile" type="file" accept=".xlsx,.xls,.xlsm">
        <b>엑셀 파일 선택</b>
        <span id="secondName">선택된 파일 없음</span>
      </label>
      <div id="secondStatus" class="status">대기 중</div>
    </div>
  </section>

  <div class="buttons">
    <button id="analyzeBtn" class="primary">분석하기</button>
    <button id="resetBtn">초기화</button>
    <button id="downloadBtn" disabled>현재 대상자 엑셀 저장</button>
  </div>

  <section id="monthBar" class="month-bar hidden">
    <button id="prevMonth">‹</button>
    <select id="monthSelect"></select>
    <button id="nextMonth">›</button>
  </section>

  <section id="mainGrid" class="main-grid hidden">
    <aside class="people-panel">
      <div class="people-head">
        <h2>대상자 목록</h2>
        <input id="personSearch" type="search" placeholder="이름·인정번호 검색">
      </div>
      <div class="people-table-wrap">
        <table class="people-table">
          <thead>
            <tr>
              <th>연번</th>
              <th>수급자명</th>
              <th>등급</th>
              <th>본인부담률</th>
              <th>계획</th>
              <th>이동</th>

            </tr>
          </thead>
          <tbody id="peopleBody"></tbody>
        </table>
      </div>
      <div class="people-foot" id="peopleFoot"></div>
    </aside>

    <section class="detail-panel">
      <div class="detail-head">
        <div>
          <h2 id="title">대상자를 선택하세요</h2>
          <p id="subtitle">첫 번째 파일의 계획 시작·종료시간을 왼쪽에 고정하고, 날짜별 결과는 오른쪽 체크표에서 확인합니다.</p>
        </div>
        <div class="legend">
          <span class="legend-item ok">✓ 일치</span>
          <span class="legend-item warn">! 수정필요</span>
          <span class="legend-item absent">결석</span>
          <span class="legend-item unused">미이용</span>
        </div>
      </div>

      <section class="summary billing-summary">
        <div><span>본인부담률</span><strong id="copayRate">-</strong></div>
        <div><span>적기통보 기준시간</span><strong id="notifyBase">-</strong></div>
        <div><span>평균 계산 대상일</span><strong id="attendCount">0일</strong></div>
        <div><span>18시 초과분 합계</span><strong id="lateExtraTotal">0분</strong></div>
        <div><span>청구 기본시간</span><strong id="billingBase">-</strong></div>

        <div><span>맞춤 청구금액</span><strong id="monthlyAmount">0원</strong></div>
        <div><span>두 번째 파일 급여총액</span><strong id="secondFileAmount">0원</strong></div>
        <div><span>금액 차이</span><strong id="amountDiff">0원</strong></div>
        <div><span>금액 맞춤상태</span><strong id="amountStatus">-</strong></div>
      </section>

      <div class="billing-guide" id="billingGuide">대상자를 선택하면 청구 권장안을 계산합니다.</div>

      <div class="section-title">
        <div>
          <h3>청구 권장 일정</h3>
          <p>수가 종류별로 한 행만 생성하고, 해당 날짜에 체크합니다. 체크표는 가로 스크롤 없이 한 화면에 맞춰 표시합니다. 두 번째 파일의 일자별 급여총액을 청구 일정의 체크 날짜에 그대로 배분하여 월 급여총액에 맞춥니다. 18시 이후 하원이 없는 달은 두 번째 파일 급여총액과 정확히 같게 만들고, 18시 이후 하원이 있는 달도 1,000원 이상 차이가 나지 않도록 맞춥니다.</p>
        </div>
      </div>

      <div class="schedule-scroll billing-scroll">
        <table class="schedule-table billing-table">
          <thead id="thead"></thead>
          <tbody id="tbody"></tbody>
        </table>
      </div>

      <div class="section-title sub">
        <div>
          <h3>출결 · 미이용 확인</h3>
          <p>미이용은 평일이면서 첫 번째 파일에 적기통보 계획이 있는 날짜만 반영하며, 해당 수가 단가의 50%를 청구합니다.</p>
        </div>
      </div>

      <div class="schedule-scroll status-scroll">
        <table class="schedule-table status-table">
          <thead id="statusHead"></thead>
          <tbody id="statusBody"></tbody>
        </table>
      </div>
    </section>
  </section>

  <section class="note">
    <b>판정 기준</b>
    <p>
      첫 번째 파일은 전달에 등록한 <b>적기통보 계획</b>으로 보고, 두 번째 파일은 실제 이용 결과로 봅니다. 두 번째 파일 상단의 <b>본인부담률</b>도 함께 읽어 대상자 목록과 상세 화면에 표시합니다.
      평일 기본 수가와 실제 수가가 동일하고 18:00 이후 하원한 출석일의 초과분만 합산한 뒤 해당 일수로 나누고 반올림하여
      청구용 기본 종료시간을 계산합니다. 예: 18시 초과분 합계 60분 ÷ 해당 출석 4일 = 15분 → 기존 시작시간 유지 + 종료 18:15. 외출·조기 하원 등으로 수가가 달라진 날, 토·일요일, 결석·미이용, 18시 정각 및 이전 하원은 제외합니다.
      이후 실제 이용수가가 기본 수가와 다른 날짜는 <b>수가 종류별로 한 행씩만</b> 추가하여 해당 날짜를 체크합니다.
      미이용은 평일이면서 첫 번째 파일에 계획이 있는 경우만 정상으로 봅니다.
    </p>
  </section>
</main>
</body>
</html>
