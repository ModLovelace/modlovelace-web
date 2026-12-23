"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronDown, Laptop, Moon, Sun } from "lucide-react";

const subscribeNoop = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  if (!mounted) {
    return (
      <div className="h-8 px-2.5 border border-[var(--border)] bg-transparent opacity-50 flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--muted)]">
        <Laptop className="w-3.5 h-3.5 text-[var(--emerald)]" />
        <span className="hidden sm:inline">Tema</span>
      </div>
    );
  }

  const options = [
    { value: "light", label: "Claro", icon: Sun },
    { value: "dark", label: "Oscuro", icon: Moon },
    { value: "system", label: "Sistema", icon: Laptop },
  ];

  const currentOption =
    options.find((opt) => opt.value === theme) || options[2];
  const CurrentIcon = currentOption.icon;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="h-8 px-2.5 border border-[var(--border)] hover:border-[var(--emerald)] bg-[var(--background)] text-[var(--foreground)] flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] transition-colors cursor-pointer"
        aria-label="Seleccionar tema visual"
        aria-expanded={isOpen}
      >
        <CurrentIcon className="w-3.5 h-3.5 text-[var(--emerald)]" />
        <span className="hidden sm:inline">{currentOption.label}</span>
        <ChevronDown
          className={`w-3 h-3 text-[var(--muted)] transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-36 border border-[var(--border)] bg-[var(--card)] py-1 shadow-lg z-50">
          <div className="px-3 py-1.5 text-[9px] uppercase font-mono text-[var(--muted)] tracking-[0.18em] border-b border-[var(--border)] mb-1">
            Apariencia
          </div>

          {options.map((option) => {
            const Icon = option.icon;
            const isSelected = theme === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setTheme(option.value);
                  setIsOpen(false);
                }}
                className={`w-full px-3 py-2 flex items-center justify-between text-[11px] font-mono tracking-wide transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[var(--emerald-soft)] text-[var(--emerald)] font-semibold"
                    : "text-[var(--foreground)] hover:bg-[var(--surface-alt)]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5" />
                  <span>{option.label}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
