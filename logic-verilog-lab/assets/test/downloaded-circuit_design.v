// ───────────────────────────────────────────────
// Logic & Verilog Lab · 자동 생성 Verilog RTL
// 회로: 반가산기 · 부품 6개 · 전선 6개
// 생성: 2026-12-27
// ───────────────────────────────────────────────
module circuit_design (
  input  wire A,
  input  wire B,
  output wire S,
  output wire C
);

  // 내부 신호
  wire xor_1;
  wire and_1;

  assign xor_1 = A ^ B; // XOR
  assign and_1 = A & B; // AND
  assign S = xor_1; // 출력 LED S
  assign C = and_1; // 출력 LED C

endmodule
