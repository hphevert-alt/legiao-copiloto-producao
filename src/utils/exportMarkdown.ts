import { AppState } from '../types';
import { countWords, formatDateBR, formatSecondsToMMSS } from './text';

export interface ExportOptions {
  includeChecklist: boolean;
  includeScript: boolean;
  includeSources: boolean;
  includeSchedule: boolean;
  includePrompt: boolean;
  includeMetrics: boolean;
}

export function buildMuseMarkdown(state: AppState, options: ExportOptions): string {
  const projectTitle = state.checklist.projectName.trim() || 'Projeto sem nome';
  const generatedAt = new Date().toLocaleString('pt-BR');

  const lines: string[] = [
    `# Legião Copiloto de Produção — Resumo para o Muse`,
    ``,
    `**Projeto:** ${projectTitle}`,
    `**Gerado em:** ${generatedAt}`,
    ``,
  ];

  if (options.includeChecklist) {
    const done = state.checklist.items.filter((i) => i.checked);
    const pending = state.checklist.items.filter((i) => !i.checked);
    const pct = Math.round((done.length / state.checklist.items.length) * 100);

    lines.push(`## 1. Checklist QC (${done.length}/${state.checklist.items.length} — ${pct}%)`);
    lines.push(``);
    if (pending.length === 0) {
      lines.push(`Todos os 10 itens do Checklist QC estão concluídos.`);
    } else {
      lines.push(`### Itens pendentes (${pending.length})`);
      pending.forEach((item) => {
        lines.push(`- [ ] ${item.id}. ${item.label}`);
      });
    }
    if (done.length > 0) {
      lines.push(``);
      lines.push(`### Itens concluídos (${done.length})`);
      done.forEach((item) => {
        lines.push(`- [x] ${item.id}. ${item.label}`);
      });
    }
    if (state.checklist.notes.trim()) {
      lines.push(``);
      lines.push(`**Observações:** ${state.checklist.notes.trim()}`);
    }
    lines.push(``);
  }

  if (options.includeScript) {
    const words = countWords(state.script.text);
    const chars = state.script.text.length;
    const wpm = state.script.wpm || 150;
    const seconds = words > 0 ? Math.round((words / wpm) * 60) : 0;
    const target60 = Math.round(wpm * 1);
    const target180 = Math.round(wpm * 3);

    lines.push(`## 2. Roteiro e Duração`);
    lines.push(``);
    lines.push(`- **Palavras:** ${words}`);
    lines.push(`- **Caracteres:** ${chars}`);
    lines.push(`- **Ritmo:** ${wpm} palavras/min`);
    lines.push(`- **Duração estimada:** ${seconds}s (${formatSecondsToMMSS(seconds)})`);
    lines.push(`- **Meta 60s:** ${target60} palavras (${words >= target60 ? `+${words - target60} sobrando` : `faltam ${target60 - words}`})`);
    lines.push(`- **Meta 3min:** ${target180} palavras (${words >= target180 ? `+${words - target180} sobrando` : `faltam ${target180 - words}`})`);
    if (state.script.text.trim()) {
      lines.push(``);
      lines.push(`### Texto do roteiro`);
      lines.push(``);
      lines.push(state.script.text.trim());
    } else {
      lines.push(``);
      lines.push(`_Nenhum roteiro inserido até o momento._`);
    }
    lines.push(``);
  }

  if (options.includeSources) {
    lines.push(`## 3. Fontes e Fatos (${state.sources.length})`);
    lines.push(``);
    if (state.sources.length === 0) {
      lines.push(`_Nenhuma fonte cadastrada._`);
    } else {
      state.sources.forEach((src, idx) => {
        const statusLabel = src.status === 'conferido' ? 'Conferido' : 'Pendente';
        lines.push(`${idx + 1}. **[${statusLabel}]** ${src.fato}`);
        lines.push(`   - Fonte: ${src.fonte || '—'}${src.url ? ` (${src.url})` : ''} · Data: ${formatDateBR(src.data)}`);
      });
    }
    lines.push(``);
  }

  if (options.includeSchedule) {
    lines.push(`## 4. Agenda Anti-Duplicação (${state.schedule.length})`);
    lines.push(``);
    if (state.schedule.length === 0) {
      lines.push(`_Nenhum item na agenda._`);
    } else {
      const sorted = [...state.schedule].sort((a, b) => a.data.localeCompare(b.data));
      sorted.forEach((item) => {
        lines.push(
          `- **${formatDateBR(item.data)}** · ${item.plataforma} · ${item.status} — Tema: *${item.tema}* | Título: **${item.titulo}**`
        );
      });
    }
    lines.push(``);
  }

  if (options.includePrompt) {
    lines.push(`## 5. Último Prompt Flow/Firefly`);
    lines.push(``);
    if (state.prompts.lastGeneratedPrompt.trim()) {
      lines.push(`- **Plataforma:** ${state.prompts.plataforma}`);
      lines.push(`- **Duração:** ${state.prompts.duracao || '—'}`);
      if (state.prompts.lastGeneratedAt) {
        lines.push(`- **Gerado em:** ${state.prompts.lastGeneratedAt}`);
      }
      lines.push(``);
      lines.push('```text');
      lines.push(state.prompts.lastGeneratedPrompt.trim());
      lines.push('```');
    } else {
      lines.push(`_Nenhum prompt gerado ainda._`);
    }
    lines.push(``);
  }

  if (options.includeMetrics) {
    lines.push(`## 6. Métricas 1h (${state.metrics.length} vídeos)`);
    lines.push(``);
    if (state.metrics.length === 0) {
      lines.push(`_Nenhuma métrica registrada._`);
    } else {
      const ranked = [...state.metrics].sort((a, b) => b.views1h - a.views1h);
      const total = ranked.reduce((acc, item) => acc + item.views1h, 0);
      const avg = total / ranked.length;
      const best = ranked[0];

      lines.push(`- **Melhor desempenho:** ${best.titulo} (${best.views1h} visualizações em 1h)`);
      lines.push(`- **Média 1h:** ${avg.toFixed(1)} visualizações`);
      lines.push(``);
      lines.push(`| Posição | Vídeo | Views 1h |`);
      lines.push(`| :---: | :--- | ---: |`);
      ranked.forEach((m, i) => {
        lines.push(`| #${i + 1} | ${m.titulo} | ${m.views1h} |`);
      });
    }
    lines.push(``);
  }

  return lines.join('\n').trim() + '\n';
}
