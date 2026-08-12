import { Router } from 'express'
import { protect } from '../middleware/auth.middleware.js'
import { createdLead, deleteLead, getLead, getleads, reorderLeads, updateLead } from '../controller/lead.controller.js'
const router = Router()

router.use(protect)

router.patch("/reorder", reorderLeads)
router.route("/").get(getleads).post(createdLead)
router.route("/:id").get(getLead).put(updateLead).delete(deleteLead)

export default router