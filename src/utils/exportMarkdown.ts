import { AppState } from '../types';
import { CURRENT_BACKUP_VERSION } from './storage';
import { countWords, formatDateBR, formatSecondsToMMSS } from './text';

export interface ExportOptions {
  includeRules: boolean;
  includeCommentTasks: boolean;
  includeChecklist: boolean;
  includeScript: boolean;
  includeSources: boolean;
  includeSchedule: boolean;
  includePrompt: boolean;
  includeMetrics: boolean;
}

export const ALL_EXPORT_OPTIONS: ExportOptions = {
  includeRules: true,
  includeCommentTasks: true,
  includeChecklist: true,
  includeScript: true,
  includeSources: true,
  includeSchedule: true,
  includePrompt: true,
  includeMetrics: true,
};

export function buildJsonBackup(state: AppState): string {
  return JSON.stringify(
    {
      app: 'Legião Copiloto de Produção',
      version: CURRENT_BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2
  );
}

export function parseBackupInput(rawText: string): {
  ok: boolean;
  raw?: unknown;
  error?: string;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'Cole o JSON exportado ou selecione um arquivo.' };
  }

  // Try direct JSON parse first
  try {
    const parsed = JSON.parse(trimmed);
    return { ok: true, raw: parsed };
  } catch {
    // Try extracting ```json ... ``` block from exported Markdown summary
    const fencedMatch = trimmed.match(/```json\s*([\s\S]*?)```/i);
    if (fencedMatch && fencedMatch[1]) {
      try {
        const parsed = JSON.parse(fencedMatch[1].trim());
        return { ok: true, raw: parsed };
      } catch {
        return { ok: false, error: 'O bloco JSON encontrado no texto está inválido.' };
      }
    }
    return {
      ok: false,
      error: 'Formato não reconhecido. Cole um arquivo JSON exportado pelo Copiloto ou um resumo .md que inclua o bloco JSON.',
    };
  }
}

export function buildMuseMarkdown(
  state: AppState,
  options: ExportOptions = ALL_EXPORT_OPTIONS
): string {
  const projectTitle = state.checklist.projectName.trim() || 'Projeto sem nome';
  const generatedAt = new Date().toLocaleString('pt-BR');

  const lines: string[] = [
    `# Legião Copiloto de Produção — Resumo para o Muse`,
    ``,
    `**Projeto:** ${projectTitle}`,
    `**Gerado em:** ${generatedAt}`,
    ``,
  ];

  if (options.includeRules) {
    lines.push(`## Regras Permanentes (${state.permanentRules.length})`);
    lines.push(``);
    if (state.permanentRules.length === 0) {
      lines.push(`_Nenhuma regra cadastrada._`);
    } else {
      state.permanentRules.forEach((rule, idx) => {
        lines.push(`${idx + 1}. ${rule.text}`);
      });
    }
    lines.push(``);
  }

  if (options.includeCommentTasks) {
    const done = state.commentTasks.filter((t) => t.checked).length;
    lines.push(`## Tarefas de Comentários 8h (${done}/${state.commentTasks.length})`);
    lines.push(``);
    if (state.commentTasks.length === 0) {
      lines.push(`_Nenhuma tarefa de comentário cadastrada._`);
    } else {
      state.commentTasks.forEach((task) => {
        const mark = task.checked ? 'x' : ' ';
        const extra = [task.platform, task.notes].filter(Boolean).join(' · ');
        lines.push(`- [${mark}] ${task.label}${extra ? ` (${extra})` : ''}`);
      });
    }
    lines.push(``);
  }

  if (options.includeChecklist) {
    const done = state.checklist.items.filter((i) => i.checked);
    const pending = state.checklist.items.filter((i) => !i.checked);
    const total = state.checklist.items.length;
    const pct = total > 0 ? Math.round((done.length / total) * 100) : 0;

    lines.push(`## 1. Checklist QC (${done.length}/${total} — ${pct}%)`);
    lines.push(``);
    if (total === 0) {
      lines.push(`_Nenhum item no Checklist QC._`);
    } else if (pending.length === 0) {
      lines.push(`Todos os ${total} itens do Checklist QC estão concluídos.`);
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
    lines.push(
      `- **Meta 60s:** ${target60} palavras (${
        words >= target60 ? `+${words - target60} sobrando` : `faltam ${target60 - words}`
      })`
    );
    lines.push(
      `- **Meta 3min:** ${target180} palavras (${
        words >= target180 ? `+${words - target180} sobrando` : `faltam ${target180 - words}`
      })`
    );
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
        lines.push(
          `   - Fonte: ${src.fonte || '—'}${src.url ? ` (${src.url})` : ''} · Data: ${formatDateBR(src.data)}`
        );
      });
    }
    if (state.rssLinks.length > 0) {
      lines.push(``);
      lines.push(`### Links RSS públicos de notícias (${state.rssLinks.length})`);
      state.rssLinks.forEach((rss) => {
        const cat = rss.categoria ? ` · ${rss.categoria}` : '';
        lines.push(`- [${rss.nome}](${rss.url})${cat}`);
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
    lines.push(`## 5. Prompts Flow/Firefly`);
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

    if (state.prompts.clauses.length > 0) {
      lines.push(``);
      lines.push(`### Cláusulas fixas (${state.prompts.clauses.length})`);
      state.prompts.clauses.forEach((c, idx) => {
        lines.push(`${idx + 1}. ${c.text}`);
      });
    }

    if (state.prompts.savedPrompts.length > 0) {
      lines.push(``);
      lines.push(`### Prompts salvos (${state.prompts.savedPrompts.length})`);
      state.prompts.savedPrompts.forEach((sp, idx) => {
        lines.push(``);
        lines.push(`#### ${idx + 1}. ${sp.titulo} (${sp.plataforma} · ${sp.duracao})`);
        lines.push('```text');
        lines.push(sp.content.trim());
        lines.push('```');
      });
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
