import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from './config/db.js'
import { User } from './models/User.js'
import { Lead } from './models/Lead.js'
import { Contact } from './models/Contact.js'
import { Note } from './models/Note.js'
import { Task } from './models/Task.js'

const DAY = 24 * 60 * 60 * 1000
const daysAgo = (n) => new Date(Date.now() - n * DAY)
const daysAhead = (n) => new Date(Date.now() + n * DAY)
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const pickSome = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n)
const weighted = (pairs) => {
    const total = pairs.reduce((s, [, w]) => s + w, 0)
    let r = Math.random() * total
    for (const [v, w] of pairs) {
        if ((r -= w) <= 0) return v
    }
    return pairs[0][0]
}
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "")

const COMPANIES = [
    ["Acme Corp", "acmecorp.com"], ["Globex", "globex.io"], ["Initech", "initech.com"], ["Umbrella Co", "umbrella.co"], ["Soylent", "soylent.io"], ["Hoolie", "hoolie.com"], ["Pied Piper", "piedpiper.com"], ["Vehement Capital", "vehement.io"], ["Massive Dynamic", "massivedynamic.com"], ["Wayne Enterprises", "wayneenterprises.com"],
    ["Stark Industries", "stark.io"], ["Wonka Industries", "wonka.com"], ["Cyberdyne", "cyberdyne.ai"], ["Tyrell Corp", "tyrell.com"], ["Aperture Labs", "aperture.io"], ["Black Mesa", "black.org"],
    ["Oscorp", "oscorp.com"], ["LexCorp", "lexcorp.com"], ["Nakatomi", "nakatomi.com"], ["Gekko & Co", "gekkoco.com"], ["Bluth", "bluth.com"], ["Dunder Mifflin", "dunder.com"], ["Prestige", "prestige.io"], ["Vandelay", "vandelay.com"], ["Sterling Cooper", "sterling.com"],
    ["Wernham Hogg", "wernhogg.co"], ["Hanso Foundation", "hanso.co"],
    ["Rich Industries", "rich.io"], ["Pendant Publishing", "pendant.co"],
    ["Kruger Industries", "kruger.com"], ["Genco Olive Oil", "genco.com"], ["Spacely Sprockets", "spacely.com"], ["Monsters", "monsters.com"], ["Gringotts", "gringotts.com"], ["Duff Brewing", "duff.com"], ["Planet Express", "planetexpress.com"], ["Cogswell Cogs", "cogswell.com"], ["Wayne Tech", "wayntech.com"], ["Stark Labs", "starklabs.com"]
]

const FIRST = [
    "Olive", "Noah", "Emma", "Liam", "Ava", "Ethan", "Sophia", "Max", "Isabella", "Lucas", "Mia", "Logan", "Amelia", "Jackson", "Harper", "Aiden", "Malkova", "Sweetie", "Abigail", "Henry", "Ella", "Owen", "Scarlett", "Wyatt", "Trace", "Grace", "Abella", "Leo", "Nora", "Eli", "Zoe", "Aidan", "Lilly", "Miles", "Hannah", "Jonny", "Jordan", "Ruby", "Hugo", "Maya"
]

const LAST = [
    "Oliva", "Carter", "Walsh", "Foster", "Mitchell", "Brooks", "Richard", "Hayes", "Coleman", "Patel", "Nguyen", "Okafor", "Rossi", "Kim", "Silva", "Park", "Diaz", "Murphy", "Khan", "Flores", "Bauer", "Cole", "Nash", "Webb", "Lowe", "Frost", "Ramos", "Bishop", "Greene", "Hale", "Fox", "Adren", "Lilly", "Miles", "Hannah", "Jhonny", "Jordan", "Ruby", "Hugo", "Maya"
]

const TITLE = [
    "VP of Sales", "CTO", "CEO", "Founder", "Head of Operations", "Product Lead", "Procurement Manager", "Marketing Director", "Engineering Lead", "Engineering Manager", "COO", "CFO", "Head of Growth", "Account Executive", "Solutions Architect", "Director of IT"
]

const TAGS = [
    "decision-maker", "champion", "technical", "finance", "executive", "warm", "vip", "influencer", "saas", "enterprise"
]

const SOURCES = ["Website", "Referral", "Cold Outreach", "Social", "Event", "Other"]

const LEAD_DESCRIPTIONS = [
    "Inbound from website demo request.",
    "Referred by an existing customer.",
    "Met at conference - strong technical fit.",
    "Cold outreach, early stage.",
    "Trial active, multiple stakeholders engaged.",
    ""
]

const NOTE_TEMPLATES = [
    (c) => `Discovery call with ${c} went well - strong interest in the analytics module. Loop in a solution engineer for the technical deep dive.`,
    (c) => `${c} flagged budget concerns on the Enterprise tier. Prepare an ROI one-pager before the next call.`,
    (c) => `Left a voicemail for ${c}. Follow up by email if no response within 48 hours.`,
    (c) => `${c} wants SSO + SCIM provisioning. Confirm timeline with product before committing.`,
    (c) => `Great demo with ${c}. Two stakeholders engaged, decision expected end of quarter.`,
    (c) => `${c} comparing us against a competitor on price. Emphasize support SLA and onboarding.`,
    (c) => `Renewal conversation with ${c} - likely to expand seats next quarter.`,
    (c) => `${c} requested a security questionnaire and SOC 2 report. Sent to the trust center.`,
    (c) => `Procurement at ${c} confirmed budget. Moving to contract redlines this week.`,
    (c) => `Champion at ${c} is pushing internally: legal review is the main blocker right now.`,
]

const TASK_TEMPLATES = [
    (c) => `Send proposal follow-up to ${c}`,
    (c) => `Schedule technical deep-dive with ${c}`,
    (c) => `Quarterly check-in with ${c}`,
    (c) => `Draft ROI one-pager for ${c}`,
    (c) => `Share case study with ${c}`,
    (c) => `Confirm contract redlines with ${c}`,
    (c) => `Book discovery call with ${c}`,
    (c) => `Send security docs to ${c}`,
    (c) => `Negotiate pricing with ${c}`,
    (c) => `Re-engage stalled deal at ${c}`,
]

const personName = () => `${pick(FIRST)} ${pick(LAST)}`
const emailFor = (name, domain) => `${slug(name.split(" ")[0])}@${domain}`
const phoneFor = () => `+92-3${rand(0, 99).toString().padStart(2, "0")}-${rand(1000000, 9999999)}`

const run = async () => {
    await connectDB()

    let user = await User.findOne({ email: "mehran@gmail.com" })
    if (user) {
        await Promise.all([
            Lead.deleteMany({ owner: user._id }),
            Contact.deleteMany({ owner: user._id }),
            Note.deleteMany({ owner: user._id }),
            Task.deleteMany({ owner: user._id })
        ])
    } else {
        user = await User.create({
            name: "Mehran Sangi",
            email: "mehran@gmail.com",
            password: "test@123",
            company: "Dholakpur Pvt Ltd"
        })
    }

    const owner = user._id

    const stageOrder = { New: 0, Qualified: 0, Proposal: 0, Won: 0, Lost: 0 }
    const leadDocs = []
    const usedCompanies = pickSome(COMPANIES, 40)

    for (let i = 0; i < 40; i++) {
        const [company, domain] = usedCompanies[i] || pick(COMPANIES)
        const name = personName()
        const status = weighted([
            ["New", 28], ["Qualified", 24], ["Proposal", 20], ["Won", 16], ["Lost", 12],
        ])
        const ageDays = status === "Won" || status === "Lost" ? rand(20, 175) : rand(0, 120)

        leadDocs.push({
            owner,
            name,
            email: emailFor(name, domain),
            phone: phoneFor(),
            company,
            status,
            source: pick(SOURCES),
            notes: pick(LEAD_DESCRIPTIONS),
            priority: weighted([["High", 25], ["Medium", 50], ["Low", 25]]),
            value: status === "Won"
                ? rand(15000, 120000)
                : status === "Proposal"
                    ? rand(8000, 60000)
                    : status === "Lost"
                        ? rand(3000, 40000)
                        : rand(1000, 25000),
            tags: pickSome(["saas", "enterprise", "smb", "priority"], rand(0, 2)).join(", "),
            order: stageOrder[status]++,
            createdAt: daysAgo(ageDays),
            updatedAt: daysAgo(rand(0, Math.min(ageDays, 14)))
        })
    }
    const leads = await Lead.insertMany(leadDocs)

    const contactDocs = []
    for (let i = 0; i < 26; i++) {
        const [company, domain] = pick(COMPANIES)
        const name = personName()
        contactDocs.push({
            owner,
            name,
            title: pick(TITLE),
            company,
            email: emailFor(name, domain),
            phone: phoneFor(),
            tags: pickSome(TAGS, rand(1, 3)),
            favorite: Math.random() < 0.22,
            notes: Math.random() < 0.5 ? pick([
                "Primary point of contact.",
                "Prefers email over calls.",
                "Met at SaaStr 2025.",
                "Key technical evaluator.",
            ]) : "",
            createdAt: daysAgo(rand(0, 160)),
        })
    }
    await Contact.insertMany(contactDocs)

    const noteDocs = []
    for (let i = 0; i < 22; i++) {
        const lead = pick(leads)
        noteDocs.push({
            owner,
            content: pick(NOTE_TEMPLATES)(lead.company),
            lead: lead._id,
            pinned: Math.random() < 0.25,
            createdAt: daysAgo(rand(0, 160)),
        })
    }
    await Note.insertMany(noteDocs)

    const taskDocs = []
    for (let i = 0; i < 28; i++) {
        const lead = pick(leads)
        const bucket = weighted([
            ["overdue", 22], ["today", 12], ["upcoming", 46], ["completed", 20]
        ])
        let dueDate, status, completedAt = null
        if (bucket === "overdue") {
            dueDate = daysAgo(rand(1, 18))
            status = weighted([["Pending", 60], ["In Progress", 40]])
        } else if (bucket === "today") {
            dueDate = new Date()
            status = weighted([["Pending", 50], ["In Progress", 50]])
        } else if (bucket === "upcoming") {
            dueDate = daysAhead(rand(1, 30))
            status = weighted([["Pending", 65], ["In Progress", 35]])
        } else {
            dueDate = daysAgo(rand(1, 20))
            status = "Completed"
            completedAt = daysAgo(rand(0, 10))
        }

        taskDocs.push({
            owner,
            title: pick(TASK_TEMPLATES)(lead.company),
            description: Math.random() < 0.5 ? pick([
                "Reference the latest proposal and pricing",
                "Coordinate with the solutions engineering team.",
                "Confirm the next steps and decision timeline.",
            ]) : "",
            dueDate,
            status,
            priority: weighted([["High", 35], ["Medium", 45], ["Low", 20]]),
            relatedLead: lead._id,
            completedAt,
            createdAt: daysAgo(rand(0, 40))
        })
    }
    await Task.insertMany(taskDocs)

    console.log("Seed complete for Mehran Sangi's workspace: ")
    console.log(`  * ${leads.length} leads`)
    console.log(`  * ${contactDocs.length} contacts`)
    console.log(`  * ${noteDocs.length} notes`)
    console.log(`  * ${taskDocs.length} tasks`)
    console.log(`   Login -> mehran@gmail.com / test@123`)

    await mongoose.connection.close()
    process.exit(0)
}

run().catch((err) => {
    console.error("Seed failed: ", err)
    process.exit(1)
})