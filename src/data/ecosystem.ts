export type Concept = {
  id: string;
  label: string;
  description: string;
  children: Concept[];
};

export type Region = {
  id: string;
  label: string;
  subtitle: string;
  description: string;
  form: "mind" | "world" | "creation" | "identity" | "knowledge";
  color: string;
  concepts: Concept[];
  connections: string[];
};

const concept = (id: string, label: string, description: string, children: Concept[] = []): Concept => ({
  id, label, description, children,
});

export const REGIONS: Region[] = [
  {
    id: "mind", label: "Mind & cognition", subtitle: "The architecture of thought",
    description: "Attention, memory, reasoning, learning, and the processes that let ideas become understanding.",
    form: "mind", color: "#8199A6", connections: ["knowledge", "identity", "creation"],
    concepts: [
      concept("attention", "Attention", "Selection, focus, salience, and the movement of awareness.", [
        concept("selective-attention", "Selective attention", "How a mind prioritizes one signal among many."),
        concept("working-focus", "Working focus", "Maintaining a useful thread while acting."),
        concept("attention-switching", "Attention switching", "Moving between tasks without losing context."),
      ]),
      concept("memory", "Memory architecture", "Encoding, retrieval, association, and continuity.", [
        concept("episodic-memory", "Episodic memory", "Events situated in time and experience."),
        concept("semantic-memory", "Semantic memory", "Facts, concepts, and shared meaning."),
        concept("retrieval", "Retrieval", "Cues and pathways that make stored information accessible."),
      ]),
      concept("reasoning", "Reasoning", "Inference, models, decisions, and structured thought.", [
        concept("deduction", "Deduction", "Following conclusions from stated premises."),
        concept("induction", "Induction", "Building general patterns from observations."),
        concept("causal-models", "Causal models", "Representing how changes produce outcomes."),
      ]),
      concept("learning", "Learning", "Practice, feedback, adaptation, and transfer.", [
        concept("feedback", "Feedback loops", "Using outcomes to adjust future action."),
        concept("transfer", "Transfer", "Applying knowledge in a new context."),
      ]),
    ],
  },
  {
    id: "world", label: "World systems", subtitle: "Patterns across the living world",
    description: "Places, societies, natural systems, infrastructure, events, and the forces connecting them.",
    form: "world", color: "#A9A58F", connections: ["knowledge", "identity", "creation"],
    concepts: [
      concept("geography", "Geography", "Places, terrain, climate, and spatial relationships.", [
        concept("urban-systems", "Urban systems", "The layers and rhythms of cities."),
        concept("watersheds", "Watersheds", "Connected landscapes shaped by water."),
      ]),
      concept("society", "Society", "Institutions, culture, groups, and collective behavior.", [
        concept("institutions", "Institutions", "Structures that coordinate shared activity."),
        concept("culture", "Culture", "Practices, symbols, and inherited meaning."),
      ]),
      concept("nature", "Natural systems", "Ecology, energy, climate, and interdependence.", [
        concept("ecology", "Ecology", "Relationships among organisms and environments."),
        concept("climate", "Climate", "Long-running patterns in the atmosphere."),
      ]),
      concept("time", "Time & events", "Sequences, change, causality, and historical context.", [
        concept("timelines", "Timelines", "Events arranged through time."),
        concept("turning-points", "Turning points", "Moments that redirect a system."),
      ]),
    ],
  },
  {
    id: "creation", label: "Creation", subtitle: "From possibility to form",
    description: "Ideas becoming language, designs, tools, experiments, and things that can be experienced.",
    form: "creation", color: "#A58F9D", connections: ["mind", "knowledge", "world"],
    concepts: [
      concept("design", "Design", "Form, function, systems, and experience.", [
        concept("interaction", "Interaction design", "How people and systems respond to one another."),
        concept("visual-language", "Visual language", "Shape, hierarchy, rhythm, and material."),
      ]),
      concept("engineering", "Engineering", "Building reliable structures from constraints.", [
        concept("architecture", "Architecture", "Boundaries, components, and system structure."),
        concept("prototyping", "Prototyping", "Testing a possible form before committing."),
      ]),
      concept("language", "Writing & language", "Meaning shaped through words and symbols.", [
        concept("narrative", "Narrative", "Sequences that communicate meaning."),
        concept("precision", "Precision", "Choosing language that preserves intent."),
      ]),
      concept("experiments", "Experiments", "Questions made testable through action.", [
        concept("hypotheses", "Hypotheses", "Provisional explanations that can be tested."),
        concept("iteration", "Iteration", "Improving a design through repeated trials."),
      ]),
    ],
  },
  {
    id: "identity", label: "Identity & continuity", subtitle: "Principles through change",
    description: "Values, intentions, long-term goals, preferences, and the threads that maintain continuity.",
    form: "identity", color: "#879D91", connections: ["mind", "world", "knowledge"],
    concepts: [
      concept("principles", "Principles", "Values and rules used to guide decisions.", [
        concept("boundaries", "Boundaries", "What should remain protected or separate."),
        concept("priorities", "Priorities", "How competing aims are ordered."),
      ]),
      concept("goals", "Long-term goals", "Intentions translated into direction and milestones.", [
        concept("direction", "Direction", "The broader outcome being pursued."),
        concept("milestones", "Milestones", "Observable markers of progress."),
      ]),
      concept("preferences", "Preferences", "Patterns in what feels useful, clear, or meaningful.", [
        concept("experience", "Experience", "How interactions are perceived over time."),
        concept("adaptation", "Adaptation", "How preferences evolve with context."),
      ]),
      concept("reflection", "Reflection", "Reviewing choices, outcomes, and assumptions.", [
        concept("review", "Review", "Looking back with a specific question."),
        concept("adjustment", "Adjustment", "Changing course while preserving intent."),
      ]),
    ],
  },
  {
    id: "knowledge", label: "Knowledge", subtitle: "Evidence and connected meaning",
    description: "Concepts, evidence, sources, explanations, uncertainty, and the relationships between them.",
    form: "knowledge", color: "#999CB0", connections: ["mind", "world", "creation", "identity"],
    concepts: [
      concept("science", "Science", "Methods for explaining and testing the natural world.", [
        concept("observation", "Observation", "Careful description of what is present."),
        concept("models", "Models", "Simplified representations that explain patterns."),
      ]),
      concept("history", "History", "Evidence and interpretation across time.", [
        concept("primary-sources", "Primary sources", "Evidence originating close to an event."),
        concept("interpretation", "Interpretation", "Explanations built from available evidence."),
      ]),
      concept("patterns", "Patterns", "Recurring structures across different domains.", [
        concept("systems-thinking", "Systems thinking", "Understanding parts through their relationships."),
        concept("analogy", "Analogy", "Using a known structure to illuminate another."),
      ]),
      concept("questions", "Open questions", "Uncertainty worth investigating further.", [
        concept("unknowns", "Unknowns", "What is not yet established."),
        concept("next-tests", "Next tests", "Evidence that could reduce uncertainty."),
      ]),
    ],
  },
];

export function findConcept(region: Region, id: string): Concept | undefined {
  const visit = (items: Concept[]): Concept | undefined => {
    for (const item of items) {
      if (item.id === id) return item;
      const nested = visit(item.children);
      if (nested) return nested;
    }
    return undefined;
  };
  return visit(region.concepts);
}

export function findConceptTrail(region: Region, id: string): Concept[] | undefined {
  const visit = (items: Concept[], ancestors: Concept[]): Concept[] | undefined => {
    for (const item of items) {
      const path = [...ancestors, item];
      if (item.id === id) return path;
      const nested = visit(item.children, path);
      if (nested) return nested;
    }
    return undefined;
  };
  return visit(region.concepts, []);
}

export function allConcepts(): Array<{ id: string; label: string; description: string; regionId: string }> {
  const output: Array<{ id: string; label: string; description: string; regionId: string }> = [];
  const visit = (items: Concept[], regionId: string) => items.forEach(item => {
    output.push({ id: item.id, label: item.label, description: item.description, regionId });
    visit(item.children, regionId);
  });
  REGIONS.forEach(region => visit(region.concepts, region.id));
  return output;
}
