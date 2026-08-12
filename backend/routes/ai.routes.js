import {Router} from 'express'
import {protect} from '../middleware/auth.middleware.js'
import { aiStatus, generateEmailDraft, leadSummary, salesInsights } from '../controller/ai.controller.js'

const router = Router()
router.use(protect)

router.get("/status", aiStatus)
router.post("/lead-summary", leadSummary)
router.post("/generate-email", generateEmailDraft)
router.post("/sales-insights", salesInsights)

export default router