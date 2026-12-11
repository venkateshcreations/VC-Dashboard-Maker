type TokenType =
  | 'NUMBER'
  | 'STRING'
  | 'BOOLEAN'
  | 'IDENT'
  | 'OP'
  | 'LPAREN'
  | 'RPAREN'
  | 'COMMA'
  | 'EOF';

interface Token {
  type: TokenType;
  value: string;
  bracketed?: boolean;
  pos: number;
}

type AstNode =
  | { kind: 'literal'; value: number | string | boolean }
  | { kind: 'column'; name: string }
  | { kind: 'unary'; op: string; arg: AstNode }
  | { kind: 'binary'; op: string; left: AstNode; right: AstNode }
  | { kind: 'call'; name: string; args: AstNode[] };

const SUPPORTED_FUNCTIONS: Record<string, { minArgs: number; maxArgs: number }> = {
  SUM: { minArgs: 1, maxArgs: 32 },
  AVG: { minArgs: 1, maxArgs: 32 },
  MIN: { minArgs: 1, maxArgs: 32 },
  MAX: { minArgs: 1, maxArgs: 32 },
  ABS: { minArgs: 1, maxArgs: 1 },
  ROUND: { minArgs: 1, maxArgs: 2 },
  IF: { minArgs: 3, maxArgs: 3 },
  RUNNING_TOTAL: { minArgs: 1, maxArgs: 1 },
  MOVING_AVG: { minArgs: 1, maxArgs: 2 },
  PCT_OF_TOTAL: { minArgs: 1, maxArgs: 1 },
  YOY_GROWTH: { minArgs: 1, maxArgs: 1 },
};

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Bracketed column name: [Column Name]
    if (ch === '[') {
      const start = i;
      i++;
      let name = '';
      while (i < input.length && input[i] !== ']') {
        name += input[i];
        i++;
      }
      if (i >= input.length || input[i] !== ']') {
        throw new Error(`Unclosed column bracket '[' at position ${start}`);
      }
      i++;
      const trimmed = name.trim();
      if (!trimmed) {
        throw new Error(`Empty column name '[]' at position ${start}`);
      }
      tokens.push({ type: 'IDENT', value: trimmed, bracketed: true, pos: start });
      continue;
    }

    // String literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const start = i;
      i++;
      let str = '';
      while (i < input.length && input[i] !== quote) {
        if (input[i] === '\\' && i + 1 < input.length) {
          i++;
        }
        str += input[i];
        i++;
      }
      if (i >= input.length || input[i] !== quote) {
        throw new Error(`Unterminated string literal at position ${start}`);
      }
      i++;
      tokens.push({ type: 'STRING', value: str, pos: start });
      continue;
    }

    // Number literal
    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < input.length && /[0-9]/.test(input[i + 1]))) {
      const start = i;
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && (/[0-9]/.test(input[i]) || input[i] === '.')) {
        if (input[i] === '.') dotCount++;
        if (dotCount > 1) {
          throw new Error(`Invalid number format at position ${start}`);
        }
        numStr += input[i];
        i++;
      }
      tokens.push({ type: 'NUMBER', value: numStr, pos: start });
      continue;
    }

    // Multi-char operators
    const twoChar = input.slice(i, i + 2);
    if (
      twoChar === '>=' ||
      twoChar === '<=' ||
      twoChar === '!=' ||
      twoChar === '<>' ||
      twoChar === '==' ||
      twoChar === '&&' ||
      twoChar === '||'
    ) {
      tokens.push({ type: 'OP', value: twoChar, pos: i });
      i += 2;
      continue;
    }

    // Single-char operators and delimiters
    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: ch, pos: i });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ch, pos: i });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'COMMA', value: ch, pos: i });
      i++;
      continue;
    }
    if ('+-*/%><=!'.includes(ch)) {
      tokens.push({ type: 'OP', value: ch, pos: i });
      i++;
      continue;
    }

    // Identifier / function / keyword
    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i];
        i++;
      }
      const upper = ident.toUpperCase();
      if (upper === 'TRUE' || upper === 'FALSE') {
        tokens.push({ type: 'BOOLEAN', value: upper, pos: start });
      } else if (upper === 'AND' || upper === 'OR' || upper === 'NOT') {
        tokens.push({ type: 'OP', value: upper, pos: start });
      } else {
        tokens.push({ type: 'IDENT', value: ident, bracketed: false, pos: start });
      }
      continue;
    }

    throw new Error(`Unexpected character '${ch}' at position ${i}`);
  }

  tokens.push({ type: 'EOF', value: '', pos: input.length });
  return tokens;
}

class FormulaParser {
  private tokens: Token[];
  private cursor = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(): Token {
    return this.tokens[this.cursor] ?? this.tokens[this.tokens.length - 1];
  }

  private consume(): Token {
    const tok = this.peek();
    if (tok.type !== 'EOF') this.cursor++;
    return tok;
  }

  private matchOp(...ops: string[]): string | null {
    const tok = this.peek();
    if (tok.type === 'OP' && ops.includes(tok.value)) {
      this.consume();
      return tok.value;
    }
    return null;
  }

  parse(): AstNode {
    const expr = this.parseOr();
    if (this.peek().type !== 'EOF') {
      throw new Error(`Unexpected token '${this.peek().value}' at position ${this.peek().pos}`);
    }
    return expr;
  }

  private parseOr(): AstNode {
    let left = this.parseAnd();
    while (true) {
      const op = this.matchOp('||', 'OR');
      if (!op) break;
      const right = this.parseAnd();
      left = { kind: 'binary', op: 'OR', left, right };
    }
    return left;
  }

  private parseAnd(): AstNode {
    let left = this.parseEquality();
    while (true) {
      const op = this.matchOp('&&', 'AND');
      if (!op) break;
      const right = this.parseEquality();
      left = { kind: 'binary', op: 'AND', left, right };
    }
    return left;
  }

  private parseEquality(): AstNode {
    let left = this.parseComparison();
    while (true) {
      const op = this.matchOp('=', '==', '!=', '<>');
      if (!op) break;
      const right = this.parseComparison();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseComparison(): AstNode {
    let left = this.parseAdditive();
    while (true) {
      const op = this.matchOp('>', '<', '>=', '<=');
      if (!op) break;
      const right = this.parseAdditive();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseAdditive(): AstNode {
    let left = this.parseMultiplicative();
    while (true) {
      const op = this.matchOp('+', '-');
      if (!op) break;
      const right = this.parseMultiplicative();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseMultiplicative(): AstNode {
    let left = this.parseUnary();
    while (true) {
      const op = this.matchOp('*', '/', '%');
      if (!op) break;
      const right = this.parseUnary();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseUnary(): AstNode {
    const op = this.matchOp('+', '-', '!', 'NOT');
    if (op) {
      const arg = this.parseUnary();
      return { kind: 'unary', op, arg };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): AstNode {
    const tok = this.peek();

    if (tok.type === 'NUMBER') {
      this.consume();
      return { kind: 'literal', value: Number(tok.value) };
    }

    if (tok.type === 'STRING') {
      this.consume();
      return { kind: 'literal', value: tok.value };
    }

    if (tok.type === 'BOOLEAN') {
      this.consume();
      return { kind: 'literal', value: tok.value === 'TRUE' };
    }

    if (tok.type === 'LPAREN') {
      this.consume();
      const inner = this.parseOr();
      if (this.peek().type !== 'RPAREN') {
        throw new Error(`Expected ')' at position ${this.peek().pos}`);
      }
      this.consume();
      return inner;
    }

    if (tok.type === 'IDENT') {
      this.consume();
      if (!tok.bracketed && this.peek().type === 'LPAREN') {
        const fnName = tok.value.toUpperCase();
        const spec = SUPPORTED_FUNCTIONS[fnName];
        if (!spec) {
          throw new Error(`Unknown function '${tok.value}'`);
        }
        this.consume(); // '('
        const args: AstNode[] = [];
        if (this.peek().type !== 'RPAREN') {
          args.push(this.parseOr());
          while (this.peek().type === 'COMMA') {
            this.consume();
            args.push(this.parseOr());
          }
        }
        if (this.peek().type !== 'RPAREN') {
          throw new Error(`Expected ')' after arguments to ${fnName}`);
        }
        this.consume();
        if (args.length < spec.minArgs || args.length > spec.maxArgs) {
          throw new Error(
            `${fnName} expects ${spec.minArgs === spec.maxArgs ? spec.minArgs : `${spec.minArgs}-${spec.maxArgs}`} argument(s), got ${args.length}`
          );
        }
        return { kind: 'call', name: fnName, args };
      }

      return { kind: 'column', name: tok.value };
    }

    throw new Error(`Unexpected token '${tok.value || 'EOF'}' at position ${tok.pos}`);
  }
}

function collectReferencedColumns(node: AstNode, out: Set<string>): void {
  switch (node.kind) {
    case 'column':
      out.add(node.name);
      break;
    case 'unary':
      collectReferencedColumns(node.arg, out);
      break;
    case 'binary':
      collectReferencedColumns(node.left, out);
      collectReferencedColumns(node.right, out);
      break;
    case 'call':
      for (const arg of node.args) {
        collectReferencedColumns(arg, out);
      }
      break;
    case 'literal':
      break;
  }
}

function toNum(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (val === null || val === undefined || String(val).trim() === '') return null;
  const cleaned = String(val).replace(/[$,%]/g, '').replace(/,/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function isTruthy(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0 && !Number.isNaN(val);
  if (val === null || val === undefined) return false;
  const s = String(val).trim().toLowerCase();
  return s !== '' && s !== 'false' && s !== '0';
}

function valuesEqual(a: unknown, b: unknown): boolean {
  const numA = toNum(a);
  const numB = toNum(b);
  if (numA !== null && numB !== null) return numA === numB;
  if (a === null || a === undefined) return b === null || b === undefined;
  if (b === null || b === undefined) return false;
  return String(a) === String(b);
}

function evaluateAst(
  ast: AstNode,
  rows: Record<string, unknown>[]
): (number | string | null)[] {
  const colCache = new Map<string, (number | null)[]>();
  const aggCache = new Map<string, number | null>();

  const getNumericSeries = (colName: string): (number | null)[] => {
    const cached = colCache.get(colName);
    if (cached) return cached;
    const series = rows.map((r) => toNum(r[colName]));
    colCache.set(colName, series);
    return series;
  };

  const getColAggregate = (colName: string, kind: 'SUM' | 'AVG' | 'MIN' | 'MAX'): number | null => {
    const cacheKey = `${kind}:${colName}`;
    if (aggCache.has(cacheKey)) return aggCache.get(cacheKey) ?? null;

    const nums = getNumericSeries(colName).filter((n): n is number => n !== null);
    let result: number | null = null;
    if (nums.length > 0) {
      if (kind === 'SUM') result = nums.reduce((a, b) => a + b, 0);
      else if (kind === 'AVG') result = nums.reduce((a, b) => a + b, 0) / nums.length;
      else if (kind === 'MIN') result = Math.min(...nums);
      else if (kind === 'MAX') result = Math.max(...nums);
    }
    aggCache.set(cacheKey, result);
    return result;
  };

  const evalNode = (node: AstNode, rowIndex: number): unknown => {
    switch (node.kind) {
      case 'literal':
        return node.value;

      case 'column':
        return rows[rowIndex]?.[node.name] ?? null;

      case 'unary': {
        const val = evalNode(node.arg, rowIndex);
        if (node.op === '!' || node.op === 'NOT') return !isTruthy(val);
        const n = toNum(val);
        if (n === null) return null;
        return node.op === '-' ? -n : n;
      }

      case 'binary': {
        if (node.op === 'AND') {
          return isTruthy(evalNode(node.left, rowIndex)) && isTruthy(evalNode(node.right, rowIndex));
        }
        if (node.op === 'OR') {
          return isTruthy(evalNode(node.left, rowIndex)) || isTruthy(evalNode(node.right, rowIndex));
        }

        const left = evalNode(node.left, rowIndex);
        const right = evalNode(node.right, rowIndex);

        if (node.op === '=' || node.op === '==') return valuesEqual(left, right);
        if (node.op === '!=' || node.op === '<>') return !valuesEqual(left, right);

        const lNum = toNum(left);
        const rNum = toNum(right);

        if (node.op === '+') {
          if (typeof left === 'string' || typeof right === 'string') {
            if (lNum !== null && rNum !== null) return lNum + rNum;
            return `${left ?? ''}${right ?? ''}`;
          }
          if (lNum === null || rNum === null) return null;
          return lNum + rNum;
        }

        if (lNum === null || rNum === null) return null;

        switch (node.op) {
          case '-':
            return lNum - rNum;
          case '*':
            return lNum * rNum;
          case '/':
            return rNum === 0 ? null : lNum / rNum;
          case '%':
            return rNum === 0 ? null : lNum % rNum;
          case '>':
            return lNum > rNum;
          case '<':
            return lNum < rNum;
          case '>=':
            return lNum >= rNum;
          case '<=':
            return lNum <= rNum;
          default:
            return null;
        }
      }

      case 'call': {
        const fn = node.name;

        if (fn === 'IF') {
          const cond = evalNode(node.args[0], rowIndex);
          return isTruthy(cond)
            ? evalNode(node.args[1], rowIndex)
            : evalNode(node.args[2], rowIndex);
        }

        if (fn === 'ABS') {
          const n = toNum(evalNode(node.args[0], rowIndex));
          return n === null ? null : Math.abs(n);
        }

        if (fn === 'ROUND') {
          const n = toNum(evalNode(node.args[0], rowIndex));
          if (n === null) return null;
          const decimals = node.args[1] ? Math.max(0, Math.round(toNum(evalNode(node.args[1], rowIndex)) ?? 0)) : 0;
          const factor = Math.pow(10, decimals);
          return Math.round(n * factor) / factor;
        }

        if (fn === 'SUM' || fn === 'AVG' || fn === 'MIN' || fn === 'MAX') {
          if (node.args.length === 1 && node.args[0].kind === 'column') {
            return getColAggregate(node.args[0].name, fn);
          }
          const nums = node.args
            .map((arg) => toNum(evalNode(arg, rowIndex)))
            .filter((n): n is number => n !== null);
          if (nums.length === 0) return null;
          if (fn === 'SUM') return nums.reduce((a, b) => a + b, 0);
          if (fn === 'AVG') return nums.reduce((a, b) => a + b, 0) / nums.length;
          if (fn === 'MIN') return Math.min(...nums);
          return Math.max(...nums);
        }

        if (fn === 'RUNNING_TOTAL') {
          const series =
            node.args[0].kind === 'column'
              ? getNumericSeries(node.args[0].name)
              : rows.map((_, idx) => toNum(evalNode(node.args[0], idx)));
          let sum = 0;
          for (let idx = 0; idx <= rowIndex; idx++) {
            const v = series[idx];
            if (v !== null) sum += v;
          }
          return sum;
        }

        if (fn === 'MOVING_AVG') {
          const series =
            node.args[0].kind === 'column'
              ? getNumericSeries(node.args[0].name)
              : rows.map((_, idx) => toNum(evalNode(node.args[0], idx)));
          const windowSize = node.args[1]
            ? Math.max(1, Math.round(toNum(evalNode(node.args[1], rowIndex)) ?? 3))
            : 3;
          const start = Math.max(0, rowIndex - windowSize + 1);
          const slice: number[] = [];
          for (let idx = start; idx <= rowIndex; idx++) {
            const v = series[idx];
            if (v !== null) slice.push(v);
          }
          return slice.length > 0
            ? slice.reduce((a, b) => a + b, 0) / slice.length
            : null;
        }

        if (fn === 'PCT_OF_TOTAL') {
          if (node.args[0].kind === 'column') {
            const total = getColAggregate(node.args[0].name, 'SUM');
            const curr = getNumericSeries(node.args[0].name)[rowIndex];
            if (curr === null || total === null || total === 0) return null;
            return (curr / total) * 100;
          }
          const allVals = rows.map((_, idx) => toNum(evalNode(node.args[0], idx)));
          const total = allVals.reduce<number>((acc, v) => acc + (v ?? 0), 0);
          const curr = allVals[rowIndex];
          if (curr === null || total === 0) return null;
          return (curr / total) * 100;
        }

        if (fn === 'YOY_GROWTH') {
          if (rowIndex === 0) return null;
          const series =
            node.args[0].kind === 'column'
              ? getNumericSeries(node.args[0].name)
              : rows.map((_, idx) => toNum(evalNode(node.args[0], idx)));
          const curr = series[rowIndex];
          const prev = series[rowIndex - 1];
          if (curr === null || prev === null || prev === 0) return null;
          return ((curr - prev) / Math.abs(prev)) * 100;
        }

        return null;
      }
    }
  };

  return rows.map((_, idx) => {
    const raw = evalNode(ast, idx);
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number') {
      return Number.isFinite(raw) ? Number(raw.toFixed(6)) : null;
    }
    if (typeof raw === 'boolean') return raw ? 1 : 0;
    return String(raw);
  });
}

/**
 * Safely parses and evaluates a BI formula expression across dataset rows without using eval or new Function.
 */
export function evaluateFormula(
  expression: string,
  rows: Record<string, unknown>[]
): { values: (number | string | null)[]; error?: string } {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { values: rows.map(() => null), error: 'Formula expression cannot be empty' };
  }

  try {
    const tokens = tokenize(trimmed);
    const ast = new FormulaParser(tokens).parse();
    const values = evaluateAst(ast, rows);
    return { values };
  } catch (err) {
    return {
      values: rows.map(() => null),
      error: err instanceof Error ? err.message : 'Invalid formula expression',
    };
  }
}

/**
 * Validates syntax and column references of a formula expression against available column names.
 */
export function validateFormula(
  expression: string,
  columns: string[]
): { valid: boolean; error?: string } {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { valid: false, error: 'Formula expression cannot be empty' };
  }

  try {
    const tokens = tokenize(trimmed);
    const ast = new FormulaParser(tokens).parse();
    const referenced = new Set<string>();
    collectReferencedColumns(ast, referenced);

    const colSet = new Set(columns);
    const unknownCols = Array.from(referenced).filter((col) => !colSet.has(col));
    if (unknownCols.length > 0) {
      return {
        valid: false,
        error: `Unknown column(s): ${unknownCols.join(', ')}`,
      };
    }

    return { valid: true };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Invalid formula syntax',
    };
  }
}
