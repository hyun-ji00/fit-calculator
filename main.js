// GreenFit - Health Calculator Logic (BMR, BMI, TDEE, Macros, History & Chart)

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements - Form
  const healthForm = document.getElementById('healthForm');
  const ageInput = document.getElementById('age');
  const heightInput = document.getElementById('height');
  const weightInput = document.getElementById('weight');
  const activitySelect = document.getElementById('activity');
  const btnCalculate = document.getElementById('btnCalculate');

  // DOM Elements - Errors
  const ageError = document.getElementById('ageError');
  const heightError = document.getElementById('heightError');
  const weightError = document.getElementById('weightError');

  // DOM Elements - Result Sections
  const resultCard = document.getElementById('resultCard');
  const resultPlaceholder = document.getElementById('resultPlaceholder');
  const resultContent = document.getElementById('resultContent');

  // DOM Elements - Result Metrics
  const bmiVal = document.getElementById('bmiVal');
  const bmiStatus = document.getElementById('bmiStatus');
  const gaugePin = document.getElementById('gaugePin');
  const tdeeVal = document.getElementById('tdeeVal');

  // DOM Elements - Nutrition / Goal Tabs
  const tabButtons = document.querySelectorAll('.tab-btn');
  const goalCalVal = document.getElementById('goalCalVal');
  const goalDesc = document.getElementById('goalDesc');
  const carbPctEl = document.getElementById('carbPct');
  const carbGramsEl = document.getElementById('carbGrams');
  const carbBar = document.getElementById('carbBar');
  const proteinPctEl = document.getElementById('proteinPct');
  const proteinGramsEl = document.getElementById('proteinGrams');
  const proteinBar = document.getElementById('proteinBar');
  const fatPctEl = document.getElementById('fatPct');
  const fatGramsEl = document.getElementById('fatGrams');
  const fatBar = document.getElementById('fatBar');

  // DOM Elements - History
  const historyTableBody = document.getElementById('historyTableBody');
  const btnClearAll = document.getElementById('btnClearAll');
  const noChartData = document.getElementById('noChartData');
  const noTableData = document.getElementById('noTableData');

  // Global State
  let currentTdee = 0;
  let currentBmi = 0;
  let activeGoal = 'maintain'; // 'maintain', 'diet', 'bulk'
  let historyData = [];
  let healthChart = null;

  // Initialize
  loadHistory();
  initChart();
  updateUIHistory();

  // Event Listeners
  healthForm.addEventListener('submit', handleFormSubmit);
  
  // Real-time input validation to remove error classes
  [ageInput, heightInput, weightInput].forEach(input => {
    input.addEventListener('input', (e) => {
      if (e.target.value.trim() !== '') {
        e.target.classList.remove('invalid');
        const errorEl = document.getElementById(e.target.id + 'Error');
        if (errorEl) errorEl.classList.remove('visible');
      }
    });
  });

  // Tab Button Click Listeners
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeGoal = btn.dataset.goal;
      updateNutritionGuide();
    });
  });

  // Clear All History Listener
  btnClearAll.addEventListener('click', () => {
    if (confirm('모든 기록을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
      historyData = [];
      localStorage.removeItem('greenfit_history');
      updateUIHistory();
    }
  });

  // ==========================================
  // Form Submission & Calculation
  // ==========================================
  function handleFormSubmit(e) {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const gender = document.querySelector('input[name="gender"]:checked').value;
    const age = parseInt(ageInput.value, 10);
    const height = parseFloat(heightInput.value);
    const weight = parseFloat(weightInput.value);
    const activityFactor = parseFloat(activitySelect.value);

    // 1. BMI Calculation
    const heightInMeters = height / 100;
    currentBmi = parseFloat((weight / (heightInMeters * heightInMeters)).toFixed(1));

    // 2. BMR Calculation (Mifflin-St Jeor)
    let bmr = 0;
    if (gender === 'male') {
      bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }

    // 3. TDEE Calculation
    currentTdee = Math.round(bmr * activityFactor);

    // 4. Update UI results
    displayResults();

    // 5. Add to local storage history
    saveRecord(gender, age, height, weight);

    // Smooth Scroll to Result Card (especially useful for mobile)
    resultCard.scrollIntoView({ behavior: 'smooth' });
  }

  // ==========================================
  // Form Validation
  // ==========================================
  function validateForm() {
    let isValid = true;

    // Validate Age
    const age = parseInt(ageInput.value, 10);
    if (!age || age < 1 || age > 120) {
      showError(ageInput, ageError);
      isValid = false;
    } else {
      hideError(ageInput, ageError);
    }

    // Validate Height
    const height = parseFloat(heightInput.value);
    if (!height || height < 50 || height > 250) {
      showError(heightInput, heightError);
      isValid = false;
    } else {
      hideError(heightInput, heightError);
    }

    // Validate Weight
    const weight = parseFloat(weightInput.value);
    if (!weight || weight < 10 || weight > 300) {
      showError(weightInput, weightError);
      isValid = false;
    } else {
      hideError(weightInput, weightError);
    }

    return isValid;
  }

  function showError(input, errorEl) {
    input.classList.add('invalid');
    errorEl.classList.add('visible');
  }

  function hideError(input, errorEl) {
    input.classList.remove('invalid');
    errorEl.classList.remove('visible');
  }

  // ==========================================
  // Result Display & Pin Mapping
  // ==========================================
  function displayResults() {
    // Show results block, hide placeholder
    resultPlaceholder.classList.add('hidden');
    resultContent.classList.remove('hidden');

    // Update numbers
    bmiVal.textContent = currentBmi.toFixed(1);
    tdeeVal.textContent = currentTdee.toLocaleString();

    // Update BMI status text & color (Korean Standards)
    let statusText = '정상';
    let statusClass = 'bmi-normal';
    
    if (currentBmi < 18.5) {
      statusText = '저체중';
      statusClass = 'underweight';
      bmiStatus.style.backgroundColor = 'var(--bmi-underweight)';
    } else if (currentBmi < 23) {
      statusText = '정상';
      statusClass = 'normal';
      bmiStatus.style.backgroundColor = 'var(--bmi-normal)';
    } else if (currentBmi < 25) {
      statusText = '과체중';
      statusClass = 'overweight';
      bmiStatus.style.backgroundColor = 'var(--bmi-overweight)';
    } else {
      statusText = '비만';
      statusClass = 'obese';
      bmiStatus.style.backgroundColor = 'var(--bmi-obese)';
    }
    bmiStatus.textContent = statusText;
    bmiStatus.className = 'metric-badge'; // reset class
    bmiStatus.classList.add(statusClass);

    // Update gauge pin position
    const pinPosPercent = getPinPosition(currentBmi);
    gaugePin.style.left = `${pinPosPercent}%`;

    // Recalculate Nutrition Guides
    updateNutritionGuide();
  }

  // Map BMI index to 0-100% position on the visual gauge
  // Segments: Underweight (35%), Normal (30%), Overweight (15%), Obese (20%)
  function getPinPosition(bmi) {
    if (bmi < 15) return 5;
    if (bmi > 35) return 95;

    if (bmi < 18.5) {
      // Map 15 ~ 18.5 to 5% ~ 35%
      return 5 + ((bmi - 15) / (18.5 - 15)) * 30;
    } else if (bmi < 23) {
      // Map 18.5 ~ 23 to 35% ~ 65%
      return 35 + ((bmi - 18.5) / (23 - 18.5)) * 30;
    } else if (bmi < 25) {
      // Map 23 ~ 25 to 65% ~ 80%
      return 65 + ((bmi - 23) / (25 - 23)) * 15;
    } else {
      // Map 25 ~ 35 to 80% ~ 95%
      return 80 + ((bmi - 25) / (35 - 25)) * 15;
    }
  }

  // ==========================================
  // Nutrition & Goals Calculations
  // ==========================================
  function updateNutritionGuide() {
    if (!currentTdee) return;

    let targetCal = currentTdee;
    let macros = { carb: 50, protein: 20, fat: 30 }; // ratios
    let desc = '';

    switch (activeGoal) {
      case 'diet':
        targetCal = currentTdee - 500;
        if (targetCal < 1200) targetCal = 1200; // Calorie floor for safety BMR reasons
        macros = { carb: 40, protein: 30, fat: 30 };
        desc = '체중 감량을 위한 칼로리 결핍 설계 식단입니다. 근손실 방지를 위해 단백질 섭취 비율이 상향 조정되었습니다.';
        break;
      case 'bulk':
        targetCal = currentTdee + 500;
        macros = { carb: 55, protein: 25, fat: 20 };
        desc = '체중 및 근육량 증가를 위한 잉여 칼로리 구성 식단입니다. 강도 높은 운동을 위한 탄수화물 비율이 늘어났습니다.';
        break;
      case 'maintain':
      default:
        targetCal = currentTdee;
        macros = { carb: 50, protein: 20, fat: 30 };
        desc = '현재 상태를 일정하게 안정적으로 유지하기 위해 권장하는 표준 밸런스 식단 열량입니다.';
        break;
    }

    // Set UI goal calories
    goalCalVal.textContent = targetCal.toLocaleString();
    goalDesc.textContent = desc;

    // Macro Gram calculations (Carb: 4kcal/g, Protein: 4kcal/g, Fat: 9kcal/g)
    const carbCal = targetCal * (macros.carb / 100);
    const proteinCal = targetCal * (macros.protein / 100);
    const fatCal = targetCal * (macros.fat / 100);

    const carbGrams = Math.round(carbCal / 4);
    const proteinGrams = Math.round(proteinCal / 4);
    const fatGrams = Math.round(fatCal / 9);

    // Update Grams & Percentages in UI
    carbPctEl.textContent = macros.carb;
    carbGramsEl.textContent = `${carbGrams}g`;
    carbBar.style.width = `${macros.carb}%`;

    proteinPctEl.textContent = macros.protein;
    proteinGramsEl.textContent = `${proteinGrams}g`;
    proteinBar.style.width = `${macros.protein}%`;

    fatPctEl.textContent = macros.fat;
    fatGramsEl.textContent = `${fatGrams}g`;
    fatBar.style.width = `${macros.fat}%`;
  }

  // ==========================================
  // History Handling (localStorage)
  // ==========================================
  function loadHistory() {
    try {
      const stored = localStorage.getItem('greenfit_history');
      if (stored) {
        historyData = JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to load history data', e);
      historyData = [];
    }
  }

  function saveRecord(gender, age, height, weight) {
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    const record = {
      id: Date.now(),
      date: dateStr,
      gender: gender === 'male' ? '남성' : '여성',
      age: age,
      height: height,
      weight: weight,
      bmi: currentBmi,
      tdee: currentTdee
    };

    // Add to front of history list
    historyData.unshift(record);
    
    // Save to localStorage
    localStorage.setItem('greenfit_history', JSON.stringify(historyData));

    // Update UI components
    updateUIHistory();
  }

  function deleteRecord(id) {
    historyData = historyData.filter(item => item.id !== id);
    localStorage.setItem('greenfit_history', JSON.stringify(historyData));
    updateUIHistory();
  }

  function updateUIHistory() {
    // 1. Table Render
    historyTableBody.innerHTML = '';

    if (historyData.length === 0) {
      noTableData.classList.add('visible');
    } else {
      noTableData.classList.remove('visible');
      
      historyData.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${item.date}</td>
          <td class="num">${item.height}cm / ${item.weight}kg</td>
          <td>${item.gender} (${item.age}세)</td>
          <td class="num font-bold">${item.bmi.toFixed(1)}</td>
          <td class="num">${item.tdee.toLocaleString()} kcal</td>
          <td>
            <button type="button" class="btn btn-secondary-danger btn-sm delete-btn" data-id="${item.id}">삭제</button>
          </td>
        `;
        historyTableBody.appendChild(tr);
      });

      // Bind delete events
      const deleteBtns = historyTableBody.querySelectorAll('.delete-btn');
      deleteBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = parseInt(e.target.dataset.id, 10);
          deleteRecord(id);
        });
      });
    }

    // 2. Chart Render Update
    updateChart();
  }

  // ==========================================
  // Chart.js Visualization
  // ==========================================
  function initChart() {
    const ctx = document.getElementById('healthTrendChart').getContext('2d');
    
    healthChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: '몸무게 (kg)',
            data: [],
            borderColor: '#5F8575', // Primary Sage Green
            backgroundColor: 'rgba(95, 133, 117, 0.1)',
            borderWidth: 3,
            tension: 0.3,
            fill: true,
            yAxisID: 'yWeight',
          },
          {
            label: 'BMI 지수',
            data: [],
            borderColor: '#E76F51', // Accent Soft Orange
            backgroundColor: 'transparent',
            borderWidth: 3,
            tension: 0.3,
            pointStyle: 'rectRot',
            pointRadius: 6,
            yAxisID: 'yBmi',
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              font: {
                family: 'Noto Sans KR',
                size: 11
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            },
            ticks: {
              font: {
                family: 'Outfit',
                size: 10
              }
            }
          },
          yWeight: {
            type: 'linear',
            position: 'left',
            title: {
              display: true,
              text: '몸무게 (kg)',
              font: {
                family: 'Noto Sans KR',
                size: 11,
                weight: 'bold'
              }
            },
            ticks: {
              font: {
                family: 'Outfit'
              }
            },
            grid: {
              color: 'rgba(224, 220, 211, 0.5)'
            }
          },
          yBmi: {
            type: 'linear',
            position: 'right',
            title: {
              display: true,
              text: 'BMI 지수',
              font: {
                family: 'Noto Sans KR',
                size: 11,
                weight: 'bold'
              }
            },
            ticks: {
              font: {
                family: 'Outfit'
              }
            },
            grid: {
              drawOnChartArea: false // prevent overlay grids
            }
          }
        }
      }
    });
  }

  function updateChart() {
    if (!healthChart) return;

    if (historyData.length === 0) {
      noChartData.classList.remove('hidden');
      return;
    } else {
      noChartData.classList.add('hidden');
    }

    // Chart.js requires chronological data (past to present)
    // We reverse historyData since it is stored newest-first.
    // Also, we limit the chart to the last 10 entries for neat presentation.
    const subset = [...historyData].slice(0, 10).reverse();

    const labels = subset.map(item => item.date);
    const weightData = subset.map(item => item.weight);
    const bmiData = subset.map(item => item.bmi);

    healthChart.data.labels = labels;
    healthChart.data.datasets[0].data = weightData;
    healthChart.data.datasets[1].data = bmiData;

    healthChart.update();
  }
});
