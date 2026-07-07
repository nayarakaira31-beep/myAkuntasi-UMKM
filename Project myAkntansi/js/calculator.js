/* ============================================================
   CALCULATOR MODULE - Built-in Calculator
   ============================================================ */
const Calculator = {
    display: '0',
    expression: '',
    newNumber: true,

    init() {},

    render() {
        const page = document.getElementById('page-calculator');
        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-calculator"></i></div><h2>Kalkulator</h2></div>
            </div>
            <div class="calc-container">
                <div class="card" style="overflow:hidden;border:none;">
                    <div class="calc-display">
                        <div class="calc-expression" id="calcExpr">&nbsp;</div>
                        <div class="calc-result" id="calcDisplay">0</div>
                    </div>
                    <div class="calc-buttons">
                        <button class="calc-btn clear" onclick="Calculator.action('AC')">AC</button>
                        <button class="calc-btn clear" onclick="Calculator.action('DEL')"><i class="fas fa-delete-left"></i></button>
                        <button class="calc-btn operator" onclick="Calculator.op('%')">%</button>
                        <button class="calc-btn operator" onclick="Calculator.op('÷')">÷</button>

                        <button class="calc-btn" onclick="Calculator.num('7')">7</button>
                        <button class="calc-btn" onclick="Calculator.num('8')">8</button>
                        <button class="calc-btn" onclick="Calculator.num('9')">9</button>
                        <button class="calc-btn operator" onclick="Calculator.op('×')">×</button>

                        <button class="calc-btn" onclick="Calculator.num('4')">4</button>
                        <button class="calc-btn" onclick="Calculator.num('5')">5</button>
                        <button class="calc-btn" onclick="Calculator.num('6')">6</button>
                        <button class="calc-btn operator" onclick="Calculator.op('−')">−</button>

                        <button class="calc-btn" onclick="Calculator.num('1')">1</button>
                        <button class="calc-btn" onclick="Calculator.num('2')">2</button>
                        <button class="calc-btn" onclick="Calculator.num('3')">3</button>
                        <button class="calc-btn operator" onclick="Calculator.op('+')">+</button>

                        <button class="calc-btn wide" onclick="Calculator.num('0')">0</button>
                        <button class="calc-btn" onclick="Calculator.num('.')">.</button>
                        <button class="calc-btn equals" onclick="Calculator.calculate()">=</button>
                    </div>
                </div>
            </div>`;
    },

    updateDisplay() {
        const d = document.getElementById('calcDisplay');
        const e = document.getElementById('calcExpr');
        if (d) d.textContent = this.display;
        if (e) e.textContent = this.expression || '\u00A0';
    },

    num(n) {
        if (this.newNumber) { this.display = n === '.' ? '0.' : n; this.newNumber = false; }
        else {
            if (n === '.' && this.display.includes('.')) return;
            this.display += n;
        }
        this.updateDisplay();
    },

    op(operator) {
        this.expression = this.display + ' ' + operator + ' ';
        this.newNumber = true;
        this.updateDisplay();
    },

    action(type) {
        if (type === 'AC') { this.display = '0'; this.expression = ''; this.newNumber = true; }
        else if (type === 'DEL') {
            if (this.display.length > 1) this.display = this.display.slice(0, -1);
            else { this.display = '0'; this.newNumber = true; }
        }
        this.updateDisplay();
    },

    calculate() {
        if (!this.expression) return;
        try {
            const parts = this.expression.trim().split(' ');
            const a = parseFloat(parts[0]);
            const op = parts[1];
            const b = parseFloat(this.display);
            let result;
            switch(op) {
                case '+': result = a + b; break;
                case '−': result = a - b; break;
                case '×': result = a * b; break;
                case '÷': result = b !== 0 ? a / b : 'Error'; break;
                case '%': result = a * (b / 100); break;
                default: result = b;
            }
            this.expression = this.expression + this.display + ' =';
            this.display = typeof result === 'number' ? parseFloat(result.toFixed(10)).toString() : result.toString();
            this.newNumber = true;
        } catch(e) {
            this.display = 'Error';
            this.newNumber = true;
        }
        this.updateDisplay();
    }
};
