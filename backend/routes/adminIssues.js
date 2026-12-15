import express from 'express';
import { z } from 'zod';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { listOpenIssues, createIssue } from '../integrations/githubAdapter.js';

const router = express.Router();

const newIssueSchema = z.object({
  title: z.string().trim().min(3, 'Rubriken måste vara minst 3 tecken').max(200, 'Rubriken är för lång'),
  body: z.string().trim().max(5000, 'Beskrivningen är för lång').default(''),
});

router.use(authenticateToken, requireAdmin);

router.get('/', async (req, res) => {
  res.json(await listOpenIssues());
});

router.post('/', async (req, res) => {
  const parsed = newIssueSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  const body = `${parsed.data.body}\n\n---\nSkapad från adminpanelen av admin-id ${req.user.id}.`.trim();
  const issue = await createIssue({ title: parsed.data.title, body });
  res.status(201).json(issue);
});

export default router;
