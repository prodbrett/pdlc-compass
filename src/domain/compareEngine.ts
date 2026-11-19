import type {
  AppState,
  BaseOrgUnit,
  OrgLevel,
  RagDistribution,
  StageDefinition,
  StageProcedure,
} from '@/types/pdlc';
import { STAGES } from '@/data/framework';
import { computeStageRagMap } from '@/domain/qualityModel';
import {
  getDomainsForScope,
  getLabsForPortfolio,
  getLatestHealthcheck,
  getSquadsForScope,
  getStageProcedure,
} from '@/domain/orgHelpers';

export interface CopPeerRecommendation {
  stage: StageDefinition;
  learner: BaseOrgUnit;
  learnerDist: RagDistribution;
  mentor: BaseOrgUnit;
  mentorDist: RagDistribution;
  procedure: StageProcedure;
}

export function resolveCopPeers(state: AppState): {
  level: OrgLevel;
  peers: BaseOrgUnit[];
  selectedId: string | null;
  scopeContextLabel: string;
} {
  const s = state.scope;
  if (s.squadId !== 'all') {
    const dom = state.domains.find((d) => d.id === s.domainId);
    const domainSquads = state.squads.filter((sq) => sq.domainId === s.domainId);
    const peers = [
      ...domainSquads.filter((u) => u.id === s.squadId),
      ...domainSquads.filter((u) => u.id !== s.squadId),
    ];
    return {
      level: 'squad',
      peers,
      selectedId: s.squadId,
      scopeContextLabel: dom ? `within ${dom.name}` : 'at Squad level',
    };
  }
  if (s.domainId !== 'all') {
    const dom = state.domains.find((d) => d.id === s.domainId);
    return {
      level: 'squad',
      peers: getSquadsForScope(state, s.portfolioId, s.labId, s.domainId),
      selectedId: null,
      scopeContextLabel: dom ? `in ${dom.name}` : 'in selected Domain',
    };
  }
  if (s.labId !== 'all') {
    const lab = state.journeyLabs.find((l) => l.id === s.labId);
    return {
      level: 'domain',
      peers: getDomainsForScope(state, s.portfolioId, s.labId),
      selectedId: null,
      scopeContextLabel: lab ? `in ${lab.name}` : 'in selected Journey Lab',
    };
  }
  if (s.portfolioId !== 'all') {
    const pf = state.portfolios.find((p) => p.id === s.portfolioId);
    return {
      level: 'lab',
      peers: getLabsForPortfolio(state, s.portfolioId),
      selectedId: null,
      scopeContextLabel: pf ? `in ${pf.name}` : 'in selected Portfolio',
    };
  }
  return {
    level: 'portfolio',
    peers: state.portfolios,
    selectedId: null,
    scopeContextLabel: 'across all Portfolios',
  };
}

export function computeCopPeerInsights(
  state: AppState,
  level: OrgLevel,
  peers: BaseOrgUnit[]
): { adoptRecs: CopPeerRecommendation[]; pairRecs: CopPeerRecommendation[] } {
  const adoptRecs: CopPeerRecommendation[] = [];
  const pairRecs: CopPeerRecommendation[] = [];
  if (peers.length < 2) return { adoptRecs, pairRecs };

  const peerData = peers.map((u) => {
    const hc = getLatestHealthcheck(state, level, u.id);
    const smap = computeStageRagMap(level, hc.ratings);
    return { unit: u, smap };
  });

  STAGES.forEach((st) => {
    const strong = peerData.filter((p) => p.smap[st.id].red === 0 && p.smap[st.id].greenPct >= 67);
    const struggling = peerData.filter((p) => p.smap[st.id].red > 0 || p.smap[st.id].greenPct < 67);
    struggling.forEach((lo) => {
      const loProc = getStageProcedure(state, level, lo.unit, st.id);
      const loDist = lo.smap[st.id];

      const diffBest = strong
        .filter(
          (hi) =>
            hi.unit.id !== lo.unit.id &&
            getStageProcedure(state, level, hi.unit, st.id).name !== loProc.name
        )
        .sort((a, b) => b.smap[st.id].greenPct - a.smap[st.id].greenPct)[0];
      if (diffBest) {
        adoptRecs.push({
          stage: st,
          learner: lo.unit,
          learnerDist: loDist,
          mentor: diffBest.unit,
          mentorDist: diffBest.smap[st.id],
          procedure: getStageProcedure(state, level, diffBest.unit, st.id),
        });
      }

      const sameBest = strong
        .filter(
          (hi) =>
            hi.unit.id !== lo.unit.id &&
            getStageProcedure(state, level, hi.unit, st.id).name === loProc.name &&
            hi.smap[st.id].greenPct > loDist.greenPct
        )
        .sort((a, b) => b.smap[st.id].greenPct - a.smap[st.id].greenPct)[0];
      if (sameBest) {
        pairRecs.push({
          stage: st,
          learner: lo.unit,
          learnerDist: loDist,
          mentor: sameBest.unit,
          mentorDist: sameBest.smap[st.id],
          procedure: loProc,
        });
      }
    });
  });

  const rank = (a: CopPeerRecommendation, b: CopPeerRecommendation) =>
    b.learnerDist.red - a.learnerDist.red ||
    b.mentorDist.greenPct - b.learnerDist.greenPct - (a.mentorDist.greenPct - a.learnerDist.greenPct);

  return {
    adoptRecs: adoptRecs.sort(rank).slice(0, 4),
    pairRecs: pairRecs.sort(rank).slice(0, 4),
  };
}
