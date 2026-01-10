export interface SubAngle {
  id: string;
  name: string;
  prompt: string;
}

export interface Angle {
  id: string;
  name: string;
  description: string;
  prompt: string;
  subAngles: SubAngle[];
}

export const angles: Angle[] = [
  {
    id: "stakeholder-journey",
    name: "The Stakeholder Journey",
    description: "How people moved from A to B, consensus moments",
    prompt: "Rewrite this from the perspective of the stakeholder journey - focus on how people moved from point A to point B, the consensus moments, and the human side of change.",
    subAngles: [
      {
        id: "breakthrough-moment",
        name: "Breakthrough Moment",
        prompt: "Rewrite this highlighting the breakthrough moment when stakeholders had their 'aha' realization and everything clicked.",
      },
      {
        id: "challenge-faced",
        name: "The Challenge They Faced",
        prompt: "Rewrite this focusing on the specific challenge stakeholders were facing before the solution emerged.",
      },
      {
        id: "bringing-along",
        name: "How You Brought Them Along",
        prompt: "Rewrite this emphasizing how you guided stakeholders through the journey and helped them see the path forward.",
      },
      {
        id: "consensus-point",
        name: "The Consensus Point",
        prompt: "Rewrite this focusing on the moment when everyone aligned and agreed on the way forward.",
      },
    ],
  },
  {
    id: "commercial-excellence",
    name: "Commercial Excellence",
    description: "Business impact, why it matters",
    prompt: "Rewrite this from a commercial excellence perspective - emphasize the business impact, value creation, and why this matters to the bottom line.",
    subAngles: [
      {
        id: "business-problem",
        name: "The Business Problem",
        prompt: "Rewrite this clearly defining the business problem that needed solving and why it was critical.",
      },
      {
        id: "value-created",
        name: "The Value Created",
        prompt: "Rewrite this focusing on the tangible value and measurable outcomes that were created.",
      },
      {
        id: "why-matters",
        name: "Why This Matters",
        prompt: "Rewrite this explaining why this is strategically important and what's at stake.",
      },
      {
        id: "strategic-win",
        name: "The Strategic Win",
        prompt: "Rewrite this as a strategic win - how this positions the business for future success.",
      },
    ],
  },
  {
    id: "learning-moment",
    name: "The Learning Moment",
    description: "What surprised you, what you learned",
    prompt: "Rewrite this as a learning moment - share what surprised you, what you discovered, and the insights gained along the way.",
    subAngles: [
      {
        id: "unexpected-discovery",
        name: "The Unexpected Discovery",
        prompt: "Rewrite this highlighting what unexpectedly emerged or surprised you during this experience.",
      },
      {
        id: "assumption-challenged",
        name: "Assumption Challenged",
        prompt: "Rewrite this focusing on an assumption you held that was challenged or proven wrong.",
      },
      {
        id: "key-insight",
        name: "The Key Insight",
        prompt: "Rewrite this emphasizing the most important insight or lesson you took away from this.",
      },
      {
        id: "what-changed",
        name: "What Changed Your Thinking",
        prompt: "Rewrite this showing how this experience shifted your perspective or approach.",
      },
    ],
  },
  {
    id: "digital-transformation",
    name: "Digital Transformation Lens",
    description: "IT, data, digital change",
    prompt: "Rewrite this through a digital transformation lens - focus on the technology, data, systems, and digital capabilities involved.",
    subAngles: [
      {
        id: "tech-enabler",
        name: "Technology as Enabler",
        prompt: "Rewrite this showing how technology enabled something that wasn't possible before.",
      },
      {
        id: "data-story",
        name: "The Data Story",
        prompt: "Rewrite this with data and insights at the center - how information drove decisions or outcomes.",
      },
      {
        id: "system-evolution",
        name: "System Evolution",
        prompt: "Rewrite this focusing on how systems and processes evolved or were modernized.",
      },
      {
        id: "digital-capability",
        name: "New Digital Capability",
        prompt: "Rewrite this emphasizing the new digital capability or competency that was built.",
      },
    ],
  },
  {
    id: "action-intensity",
    name: "Action & Intensity",
    description: "Juggling problems, coordination, energy",
    prompt: "Rewrite this with action and intensity - capture the energy, the juggling of multiple challenges, and the coordination required.",
    subAngles: [
      {
        id: "in-the-thick",
        name: "In the Thick of It",
        prompt: "Rewrite this putting the reader right in the middle of the action - the pressure, pace, and intensity.",
      },
      {
        id: "juggling-act",
        name: "The Juggling Act",
        prompt: "Rewrite this showing the multiple balls in the air and how you kept everything moving.",
      },
      {
        id: "coordination-challenge",
        name: "The Coordination Challenge",
        prompt: "Rewrite this emphasizing the coordination across teams, timezones, or stakeholders required.",
      },
      {
        id: "momentum-shift",
        name: "The Momentum Shift",
        prompt: "Rewrite this capturing the moment when momentum shifted and things started moving fast.",
      },
    ],
  },
];

export function getAngle(angleId: string): Angle | undefined {
  return angles.find((a) => a.id === angleId);
}

export function getSubAngle(angleId: string, subAngleId: string): SubAngle | undefined {
  const angle = getAngle(angleId);
  return angle?.subAngles.find((sa) => sa.id === subAngleId);
}
