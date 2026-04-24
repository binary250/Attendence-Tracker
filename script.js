  // ===== SPLASH SCREEN =====
    window.addEventListener('load', () => {
      setTimeout(() => {
        const splash = document.getElementById('splashScreen');
        splash.style.display = 'none';
      }, 2500);
    });

    // ===== UTILITY FUNCTIONS =====
    const getElement = (id) => document.getElementById(id);
    const getElements = (selector) => document.querySelectorAll(selector);
    
    const formatPercent = (num) => {
      if (isNaN(num)) return '--';
      return num.toFixed(2) + '%';
    };

    const validateNumber = (value, min = 0) => {
      const num = parseFloat(value);
      return !isNaN(num) && num >= min;
    };

    const showError = (message) => {
      alert('⚠️ ' + message);
    };

    // ===== TAB SWITCHING =====
    const tabBtns = getElements('.tab-btn');
    const tabs = getElements('.tab');
    
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.target;
        
        tabBtns.forEach(b => b.classList.remove('active'));
        tabs.forEach(t => t.classList.add('hidden'));
        
        btn.classList.add('active');
        getElement(target).classList.remove('hidden');
      });
    });

    // ===== SUBMODE SWITCHING (GENERIC) =====
    const setupSubmode = (containerSelector) => {
      const container = document.querySelector(containerSelector);
      const subBtns = container.querySelectorAll('.submode-btn');
      
      subBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const targetId = btn.dataset.sub;
          
          subBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          
          container.querySelectorAll('.subform').forEach(form => {
            form.classList.add('hidden');
          });
          
          getElement(targetId).classList.remove('hidden');
        });
      });
    };

    setupSubmode('#required');
    setupSubmode('#loss');

    // ===== UPDATE STATS DISPLAY =====
    const updateStats = (prefix, total, attended) => {
      const percent = total > 0 ? (attended / total) * 100 : 0;
      getElement(`${prefix}CurrentPercent`).textContent = formatPercent(percent);
      getElement(`${prefix}AttendedStat`).textContent = attended || '--';
      getElement(`${prefix}TotalStat`).textContent = total || '--';
      
      // Color coding
      const percentEl = getElement(`${prefix}CurrentPercent`);
      if (percent >= 75) {
        percentEl.classList.remove('text-error', 'text-warning');
        percentEl.classList.add('text-success');
      } else if (percent >= 60) {
        percentEl.classList.remove('text-error', 'text-success');
        percentEl.classList.add('text-warning');
      } else {
        percentEl.classList.remove('text-success', 'text-warning');
        percentEl.classList.add('text-error');
      }
    };

    // Listen to input changes for real-time stats
    ['total', 'attended'].forEach(id => {
      getElement(id).addEventListener('input', () => {
        const total = parseFloat(getElement('total').value) || 0;
        const attended = parseFloat(getElement('attended').value) || 0;
        updateStats('req', total, attended);
      });
    });

    ['totalLoss', 'attendedLoss'].forEach(id => {
      getElement(id).addEventListener('input', () => {
        const total = parseFloat(getElement('totalLoss').value) || 0;
        const attended = parseFloat(getElement('attendedLoss').value) || 0;
        updateStats('loss', total, attended);
      });
    });

    // ===== REQUIRED ATTENDANCE CALCULATION =====
    getElement('calcRequired').addEventListener('click', () => {
      const total = parseFloat(getElement('total').value);
      const attended = parseFloat(getElement('attended').value);
      const perDay = parseFloat(getElement('classesPerDay').value);
      const resultDiv = getElement('requiredResult');
      const activeMode = document.querySelector('#required .submode-btn.active').dataset.sub;

      // Validation
      if (!validateNumber(total) || !validateNumber(attended) || !validateNumber(perDay, 1)) {
        showError('Please fill in all required fields with valid numbers.');
        return;
      }

      if (attended > total) {
        showError('Classes attended cannot exceed total classes held.');
        return;
      }

      let output = '';
      const currentPercent = (attended / total) * 100;

      if (activeMode === 'req-day') {
        const days = parseFloat(getElement('workingDays').value);
        const target = parseFloat(getElement('targetDay').value);

        if (!validateNumber(days) || !validateNumber(target, 0)) {
          showError('Please fill in all day-wise fields.');
          return;
        }

        output = `<div class="result-header">📊 Day-wise Attendance Projection</div>`;
        output += `<div class="result-content">`;
        output += `<div class="result-highlight">Current: <strong>${formatPercent(currentPercent)}</strong> | Target: <strong>${target}%</strong></div>`;
        
        let dayTotal = total;
        let dayAttended = attended;
        
        for (let i = 1; i <= days; i++) {
          dayTotal += perDay;
          dayAttended += perDay;
          const percent = (dayAttended / dayTotal) * 100;
          const colorClass = percent >= target ? 'text-success' : 'text-error';
          
          output += `
            <div class="progress-day">
              <span class="day-label">After Day ${i}</span>
              <span class="day-percent ${colorClass}">${formatPercent(percent)}</span>
            </div>
          `;
        }
        
        const finalPercent = (dayAttended / dayTotal) * 100;
        if (finalPercent >= target) {
          output += `<div class="result-highlight text-success">✅ Great! You'll reach ${formatPercent(finalPercent)} by attending all ${days} days.</div>`;
        } else {
          const needed = Math.ceil((target * dayTotal - 100 * dayAttended) / (100 - target));
          output += `<div class="result-highlight text-warning">⚠️ You'll only reach ${formatPercent(finalPercent)}. You need ${needed} more classes to hit ${target}%.</div>`;
        }
        
        output += `</div>`;
      } else {
        const upcoming = parseFloat(getElement('upcomingClasses').value);
        const target = parseFloat(getElement('targetClass').value);

        if (!validateNumber(upcoming) || !validateNumber(target, 0)) {
          showError('Please fill in all class-wise fields.');
          return;
        }

        const newAttended = attended + upcoming;
        const newTotal = total + upcoming;
        const newPercent = (newAttended / newTotal) * 100;

        output = `<div class="result-header">📊 Class-wise Attendance Projection</div>`;
        output += `<div class="result-content">`;
        output += `<div class="result-highlight">Current: <strong>${formatPercent(currentPercent)}</strong> | Target: <strong>${target}%</strong></div>`;
        
        if (newPercent >= target) {
          output += `<div class="result-highlight text-success">✅ Perfect! Attending all ${upcoming} classes will bring you to <strong>${formatPercent(newPercent)}</strong>!</div>`;
        } else {
          const needed = Math.ceil((target * newTotal - 100 * newAttended) / (100 - target));
          output += `<div class="result-highlight text-warning">⚠️ Attending all ${upcoming} classes gives you ${formatPercent(newPercent)}. You need ${needed} more classes for ${target}%.</div>`;
        }
        
        output += `</div>`;
      }

      resultDiv.innerHTML = output;
      resultDiv.classList.remove('hidden');
    });

    // ===== ATTENDANCE LOSS CALCULATION =====
    getElement('calcLoss').addEventListener('click', () => {
      const total = parseFloat(getElement('totalLoss').value);
      const attended = parseFloat(getElement('attendedLoss').value);
      const perDay = parseFloat(getElement('classesPerDayLoss').value);
      const resultDiv = getElement('lossResult');
      const activeMode = document.querySelector('#loss .submode-btn.active').dataset.sub;

      // Validation
      if (!validateNumber(total) || !validateNumber(attended) || !validateNumber(perDay, 1)) {
        showError('Please fill in all required fields with valid numbers.');
        return;
      }

      if (attended > total) {
        showError('Classes attended cannot exceed total classes held.');
        return;
      }

      const currentPercent = (attended / total) * 100;
      let output = '';

      if (activeMode === 'loss-day') {
        const days = parseFloat(getElement('absentDays').value);

        if (!validateNumber(days)) {
          showError('Please enter the number of days you plan to miss.');
          return;
        }

        const missedClasses = days * perDay;
        const newTotal = total + missedClasses;
        const newPercent = (attended / newTotal) * 100;
        const drop = currentPercent - newPercent;

        output = `<div class="result-header">⚠️ Day-wise Attendance Loss</div>`;
        output += `<div class="result-content">`;
        output += `<div class="result-highlight">Current: <strong>${formatPercent(currentPercent)}</strong></div>`;
        output += `<div class="result-highlight ${newPercent < 75 ? 'text-error' : 'text-warning'}">`;
        output += `Missing ${days} day(s) (${missedClasses} classes) → <strong>${formatPercent(newPercent)}</strong><br>`;
        output += `📉 Drop: <strong>${formatPercent(drop)}</strong></div>`;
        
        if (newPercent < 75) {
          output += `<div class="result-highlight text-error">❌ Warning: You'll fall below 75% attendance threshold!</div>`;
        }
        
        output += `</div>`;
      } else {
        const classes = parseFloat(getElement('absentClasses').value);

        if (!validateNumber(classes)) {
          showError('Please enter the number of classes you plan to miss.');
          return;
        }

        const newTotal = total + classes;
        const newPercent = (attended / newTotal) * 100;
        const drop = currentPercent - newPercent;

        output = `<div class="result-header">⚠️ Class-wise Attendance Loss</div>`;
        output += `<div class="result-content">`;
        output += `<div class="result-highlight">Current: <strong>${formatPercent(currentPercent)}</strong></div>`;
        output += `<div class="result-highlight ${newPercent < 75 ? 'text-error' : 'text-warning'}">`;
        output += `Missing ${classes} class(es) → <strong>${formatPercent(newPercent)}</strong><br>`;
        output += `📉 Drop: <strong>${formatPercent(drop)}</strong></div>`;
        
        if (newPercent < 75) {
          output += `<div class="result-highlight text-error">❌ Warning: You'll fall below 75% attendance threshold!</div>`;
        }
        
        output += `</div>`;
      }

      resultDiv.innerHTML = output;
      resultDiv.classList.remove('hidden');
      resultDiv.classList.add('warning');
    });

    // ===== RESET FUNCTIONS =====
    getElement('resetRequired').addEventListener('click', () => {
      ['total', 'attended', 'classesPerDay', 'workingDays', 'targetDay', 'upcomingClasses', 'targetClass'].forEach(id => {
        const input = getElement(id);
        if (id === 'classesPerDay' || id === 'targetDay' || id === 'targetClass') {
          input.value = id === 'classesPerDay' ? 5 : 75;
        } else {
          input.value = '';
        }
      });
      getElement('requiredResult').classList.add('hidden');
      updateStats('req', 0, 0);
    });

    getElement('resetLoss').addEventListener('click', () => {
      ['totalLoss', 'attendedLoss', 'classesPerDayLoss', 'absentDays', 'absentClasses'].forEach(id => {
        const input = getElement(id);
        if (id === 'classesPerDayLoss') {
          input.value = 5;
        } else {
          input.value = '';
        }
      });
      getElement('lossResult').classList.add('hidden');
      updateStats('loss', 0, 0);
    });

    // ===== KEYBOARD SHORTCUTS =====
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        const activeTab = document.querySelector('.tab:not(.hidden)');
        if (activeTab.id === 'required') {
          getElement('calcRequired').click();
        } else {
          getElement('calcLoss').click();
        }
      }
    });

    // Initialize stats display
    updateStats('req', 0, 0);
    updateStats('loss', 0, 0);