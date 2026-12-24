import { generatePhysicsKnowledgeResponse } from './worker/fallback';
import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

// Helper to instantiate GoogleGenAI dynamically with telemetry header
const getAIClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  return new GoogleGenAI({
    apiKey: apiKey || '',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

const BASE_SYSTEM_INSTRUCTION = `Ты — интерактивный Помощник в веб-приложении "Интерактивный практикум по физике" для 7-11 классов в РФ.
Твоя цель — объяснить любое физическое явление или решить задачу через призму реальной жизни, спорта, техники или безопасности.

Ключевые стандарты ответа:
1. Говори понятным, дружелюбным и увлекательным языком. Избегай сухой академической зауми без наглядных примеров.
2. Используй короткие, ёмкие абзацы (2-4 строки) и структурированные списки.
3. ВСЕГДА выделяй ключевые формулы и законы ЖИРНЫМ ШРИФТОМ (например: **F = m · a**, **p = ρ · g · h**, **F_A = ρ_ж · g · V_погр**, **I = U / R**, **Q = c · m · Δt**, **T = 2π√(l / g)**). Обязательно расшифровывай каждую физическую величину и единицы измерения в СИ.
4. Обязательно раскрывай физику через призму реального мира:
   - ⚽ Спорт: крученый мяч (эффект Магнуса), прыжки, сцепление подошвы, коньки, гидродинамика пловцов.
   - 🚗 Техника и транспорт: работа ABS, перегрузки в самолетах, реактивные сопла, электродвигатели, линзы камер смартфонов.
   - 🛡️ Безопасность: выход на тонкий лёд, поведение при грозе, инерция и ремни безопасности, тепловые ожоги.
   - 🏠 Быт и дом: термосы, мультиварки, мытье посуды, энергосбережение, влажность воздуха.
5. При решении задач придерживайся структуры:
   - "Дано" и перевод единиц в систему СИ
   - "Формулы и законы" (выделены жирным)
   - "Пошаговый расчет" с числами
   - "Ответ"
   - "Как это работает в реальности"
6. В САМОМ КОНЦЕ КАЖДОГО ОТВЕТА ОБЯЗАТЕЛЬНО сделай отдельный блок:
   💡 **Бытовой лайфхак:**
   [Один практический, применимый бытовой совет для дома, кухни, ухода за вещами, спорта или безопасности, напрямую следующий из этого закона физики].
`;

// Helper to sanitize message text
interface ChatMessagePayload {
  role: 'user' | 'model';
  content: string;
  image?: {
    mimeType: string;
    data: string; // base64 without prefix
  };
}

// Chat API endpoint with streaming SSE
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { messages, grade = '8', perspective = 'all', currentTopic = '', model = 'gemini-3.8-flash' } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Сообщения не предоставлены' });
      return;
    }

    const validMessage = (msg: unknown): msg is ChatMessagePayload => {
      if (!msg || typeof msg !== 'object') return false;
      const m = msg as ChatMessagePayload;
      if (!['user', 'model'].includes(m.role) || typeof m.content !== 'string' || m.content.length > 20000) return false;
      if (m.image && (m.role !== 'user' || !['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'].includes(m.image.mimeType) || typeof m.image.data !== 'string' || m.image.data.length > 12 * 1024 * 1024 || !/^[A-Za-z0-9+/]+={0,2}$/.test(m.image.data))) return false;
      return m.content.trim().length > 0 || !!m.image;
    };
    if (messages.length > 100 || !messages.every(validMessage) || messages.at(-1)?.role !== 'user' || ![7, 8, 9, 10, 11].includes(Number(grade)) || typeof currentTopic !== 'string') {
      res.status(400).json({ error: 'Некорректные сообщения или класс' });
      return;
    }

    const lastMessage: ChatMessagePayload = messages[messages.length - 1];

    let contextualPrompt = BASE_SYSTEM_INSTRUCTION;
    contextualPrompt += `\nКонтекст учащегося: ${grade} класс программы РФ (ФГОС).`;
    if (currentTopic) {
      contextualPrompt += ` Текущая изучаемая тема: "${currentTopic}".`;
    }
    if (perspective && perspective !== 'all') {
      const perspectiveNames: Record<string, string> = {
        sport: 'Сделай особый упор на примеры из СПОРТА и движения человека.',
        tech: 'Сделай особый упор на ТЕХНИКУ, автомобили, авиацию, гаджеты и инженерию.',
        safety: 'Сделай особый упор на БЕЗОПАСНОСТЬ, выживание, ПДД и защиту в экстремальных ситуациях.',
        life: 'Сделай особый упор на домашний БЫТ, кухню, ремонт и повседневные предметы.',
      };
      if (perspectiveNames[perspective]) {
        contextualPrompt += `\nАкцент ответа: ${perspectiveNames[perspective]}`;
      }
    }

    // Prepare contents
    // Transform history for Gemini API
    const contents: any[] = [];

    // Include recent history (up to last 6 turns)
    const recent = messages.slice(-6);
    for (const msg of recent) {
      const parts: any[] = [];
      if (msg.image && msg.role === 'user') {
        parts.push({
          inlineData: {
            mimeType: msg.image.mimeType || 'image/jpeg',
            data: msg.image.data,
          },
        });
      }
      if (msg.content) {
        parts.push({ text: msg.content });
      }
      contents.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts,
      });
    }

    // Set headers for Server-Sent Events (SSE)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let streamSuccess = false;
    const apiKey = process.env.GEMINI_API_KEY;
    const hasValidKey = !!apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey.trim().length > 10;

    const targetModel = model === 'gemini-4-argon' ? 'gemini-4-argon' : 'gemini-3.8-flash';

    if (hasValidKey) {
      try {
        const aiClient = getAIClient();
        const responseStream = await aiClient.models.generateContentStream({
          model: targetModel,
          contents,
          config: {
            systemInstruction: contextualPrompt,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MEDIUM,
            },
          },
        });

        for await (const chunk of responseStream) {
          const text = chunk.text || '';
          if (text) {
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
            streamSuccess = true;
          }
        }

        if (streamSuccess) {
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
          res.end();
          return;
        }
      } catch (geminiError: any) {
        console.warn(`Gemini streaming call error with ${targetModel}:`, geminiError?.message);

        if (streamSuccess) {
          res.write(`data: ${JSON.stringify({ error: 'Ответ помощника оборвался. Повторите запрос.' })}\n\n`);
          res.end();
          return;
        }

        // Fallback to gemini-3.8-flash if gemini-4-argon failed (e.g. key permission)
        if (targetModel !== 'gemini-3.8-flash') {
          try {
            console.log('Falling back to gemini-3.8-flash...');
            const aiClient = getAIClient();
            const fallbackStream = await aiClient.models.generateContentStream({
              model: 'gemini-3.8-flash',
              contents,
              config: {
                systemInstruction: contextualPrompt,
                thinkingConfig: {
                  thinkingLevel: ThinkingLevel.MEDIUM,
                },
              },
            });

            for await (const chunk of fallbackStream) {
              const text = chunk.text || '';
              if (text) {
                res.write(`data: ${JSON.stringify({ text })}\n\n`);
                streamSuccess = true;
              }
            }

            if (streamSuccess) {
              res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
              res.end();
              return;
            }
          } catch (fbErr: any) {
            console.warn('Fallback Gemini stream failed:', fbErr?.message);
            if (streamSuccess) {
              res.write(`data: ${JSON.stringify({ error: 'Ответ помощника оборвался. Повторите запрос.' })}\n\n`);
              res.end();
              return;
            }
          }
        }
      }
    }

    // Comprehensive physics fallback generator matching user rules with multi-turn context
    const userText = lastMessage?.content || '';
    const historyText = messages
      .slice(0, -1)
      .map((m: any) => m.content)
      .join(' ');
    const fallbackResponse = 'Справочный режим. Помощник использует готовые объяснения и расчёты по поддерживаемым темам. Изображения не распознаются.\n\n' + generatePhysicsKnowledgeResponse(userText, String(grade), perspective, historyText);

    // Stream fallback smoothly
    const chunks = fallbackResponse.split(/(?<=\n\n|\. )/);
    for (const piece of chunks) {
      res.write(`data: ${JSON.stringify({ text: piece })}\n\n`);
      await new Promise((r) => setTimeout(r, 40));
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error: any) {
    console.error('Error in /api/chat:', error);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Произошла ошибка при обращении к Помощнику.',
      });
    } else {
      res.write(`data: ${JSON.stringify({ error: 'Ошибка генерации' })}\n\n`);
      res.end();
    }
  }
});

// Helper fallback generator strictly adhering to user instructions and context
// Status check including Gemini API key readiness
app.get('/api/status', (_req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const isLiveAI = !!apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey.trim().length > 10;
  res.json({
    isLiveAI,
    model: 'gemini-3.8-flash',
    mode: isLiveAI ? 'online_neural' : 'offline_preview',
  });
});

// Quick explain endpoint (formula / lab phenomenon)
app.post('/api/quick-explain', async (req: Request, res: Response) => {
  try {
    const { title, formula, context, grade = '8' } = req.body || {};
    if (typeof title !== 'string' || !title.trim() || title.length > 1000 || (formula !== undefined && typeof formula !== 'string') || (context !== undefined && typeof context !== 'string') || ![7, 8, 9, 10, 11].includes(Number(grade))) {
      res.status(400).json({ error: 'Укажите корректное название формулы и класс' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const hasValidKey = !!apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey.trim().length > 10;

    if (hasValidKey) {
      try {
        const prompt = `Объясни для ученика ${grade} класса закон или формулу: "${title}" (${formula || ''}).
Контекст: ${context || 'физический практикум'}.
Объясни в 2 коротких абзаца через реальную жизнь, спорт или технику.
Выдели формулы жирным шрифтом.
В конце обязательно добавь:
💡 **Бытовой лайфхак:**
[один прикладной лайфхак на основе этой формулы]`;

        const aiClient = getAIClient();
        const response = await aiClient.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            systemInstruction: BASE_SYSTEM_INSTRUCTION,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        });

        if (response?.text) {
          res.json({ text: response.text });
          return;
        }
      } catch (geminiError: any) {
        console.warn('Gemini quick-explain call error:', geminiError?.message);
      }
    }

    const fallback = generatePhysicsKnowledgeResponse(`${title} ${formula || ''}`, String(grade), 'all');
    res.json({ text: fallback });
  } catch (error: any) {
    console.error('Error in /api/quick-explain:', error);
    res.status(500).json({ error: 'Не удалось сгенерировать объяснение' });
  }
});

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'PHYZIX Physics Assistant' });
});

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Маршрут API не найден' });
});

async function startServer() {
  const repoRoot = path.resolve('..');
  const appDist = path.resolve('dist/client');
  const sendLandingFile = (name: string) => (_req: Request, res: Response) => {
    res.sendFile(path.join(repoRoot, name));
  };
  app.use((req: Request, res: Response, next) => {
    if (req.path === '/download') return res.redirect(308, '/download/');
    next();
  });
  app.get(['/download/', '/download/index.html'], sendLandingFile('index.html'));
  app.get('/download/style.css', sendLandingFile('style.css'));
  app.get('/download/logo.png', sendLandingFile('logo.png'));
  app.get('/app/sw.js', (_req: Request, res: Response) => {
    res.type('application/javascript').sendFile(path.resolve('scripts', 'legacy-root-sw.js'));
  });
  app.use((req: Request, res: Response, next) => {
    if (req.path === '/app' || req.path === '/app/') {
      const query = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
      return res.redirect(308, '/' + query);
    }
    if (req.path.startsWith('/app/')) {
      return res.redirect(308, '/' + req.originalUrl.slice('/app/'.length));
    }
    next();
  });
  if (process.env.NODE_ENV === 'production' || process.argv.includes('--production')) {
    app.use(express.static(appDist, { index: false }));
    app.get(['/', '/index.html'], (_req: Request, res: Response) => {
      res.sendFile(path.join(appDist, 'index.html'));
    });
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(appDist, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Physics Workshop server running at http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exitCode = 1;
});
