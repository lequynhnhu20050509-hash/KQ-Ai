
export interface ChemicalElement {
  number: number;
  symbol: string;
  name: string;
  mass: number;
  category: string;
  xpos: number;
  ypos: number;
  color: string;
}

export const PERIODIC_TABLE_DATA: ChemicalElement[] = [
  { number: 1, symbol: "H", name: "Hydrogen", mass: 1.008, category: "phi-kim", xpos: 1, ypos: 1, color: "#10b981" },
  { number: 2, symbol: "He", name: "Helium", mass: 4.0026, category: "khi-hiem", xpos: 18, ypos: 1, color: "#8b5cf6" },
  { number: 3, symbol: "Li", name: "Lithium", mass: 6.94, category: "kim-loai-kiem", xpos: 1, ypos: 2, color: "#ef4444" },
  { number: 4, symbol: "Be", name: "Beryllium", mass: 9.0122, category: "kiem-tho", xpos: 2, ypos: 2, color: "#f59e0b" },
  { number: 5, symbol: "B", name: "Boron", mass: 10.81, category: "ban-kim", xpos: 13, ypos: 2, color: "#14b8a6" },
  { number: 6, symbol: "C", name: "Carbon", mass: 12.011, category: "phi-kim", xpos: 14, ypos: 2, color: "#10b981" },
  { number: 7, symbol: "N", name: "Nitrogen", mass: 14.007, category: "phi-kim", xpos: 15, ypos: 2, color: "#10b981" },
  { number: 8, symbol: "O", name: "Oxygen", mass: 15.999, category: "phi-kim", xpos: 16, ypos: 2, color: "#10b981" },
  { number: 9, symbol: "F", name: "Fluorine", mass: 18.998, category: "phi-kim", xpos: 17, ypos: 2, color: "#10b981" },
  { number: 10, symbol: "Ne", name: "Neon", mass: 20.18, category: "khi-hiem", xpos: 18, ypos: 2, color: "#8b5cf6" },
  { number: 11, symbol: "Na", name: "Sodium", mass: 22.99, category: "kim-loai-kiem", xpos: 1, ypos: 3, color: "#ef4444" },
  { number: 12, symbol: "Mg", name: "Magnesium", mass: 24.305, category: "kiem-tho", xpos: 2, ypos: 3, color: "#f59e0b" },
  { number: 13, symbol: "Al", name: "Aluminum", mass: 26.982, category: "kim-loai-yeu", xpos: 13, ypos: 3, color: "#64748b" },
  { number: 14, symbol: "Si", name: "Silicon", mass: 28.085, category: "ban-kim", xpos: 14, ypos: 3, color: "#14b8a6" },
  { number: 15, symbol: "P", name: "Phosphorus", mass: 30.974, category: "phi-kim", xpos: 15, ypos: 3, color: "#10b981" },
  { number: 16, symbol: "S", name: "Sulfur", mass: 32.06, category: "phi-kim", xpos: 16, ypos: 3, color: "#10b981" },
  { number: 17, symbol: "Cl", name: "Chlorine", mass: 35.45, category: "phi-kim", xpos: 17, ypos: 3, color: "#10b981" },
  { number: 18, symbol: "Ar", name: "Argon", mass: 39.948, category: "khi-hiem", xpos: 18, ypos: 3, color: "#8b5cf6" },
  { number: 26, symbol: "Fe", name: "Iron", mass: 55.845, category: "chuyen-tiep", xpos: 8, ypos: 4, color: "#3b82f6" },
  { number: 29, symbol: "Cu", name: "Copper", mass: 63.546, category: "chuyen-tiep", xpos: 11, ypos: 4, color: "#3b82f6" },
  { number: 79, symbol: "Au", name: "Gold", mass: 196.97, category: "chuyen-tiep", xpos: 11, ypos: 6, color: "#3b82f6" }
];

export const getCategoryName = (cat: string) => {
  const map: any = {
    "phi-kim": "Phi kim",
    "khi-hiem": "Khí hiếm",
    "kim-loai-kiem": "Kim loại kiềm",
    "kiem-tho": "Kiềm thổ",
    "ban-kim": "Bán kim",
    "kim-loai-yeu": "Kim loại yếu",
    "chuyen-tiep": "Kim loại chuyển tiếp"
  };
  return map[cat] || cat;
};
