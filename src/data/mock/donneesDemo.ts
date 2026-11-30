import { ajouterJours } from '../../engine/dates';
import type { DateISO, Donnees, Play } from '../../types';
import plays from '../plays.json';

/**
 * Données FICTIVES de démonstration : noms inventés, aucune donnée réelle hormis le référentiel des plays.
 * Les dates sont calculées depuis `aujourdhui` pour que la démo reste parlante quel que soit le jour.
 */
export function donneesDemo(aujourdhui: DateISO): Donnees {
  const j = (n: number) => ajouterJours(aujourdhui, n);
  return {
    plays: plays as Play[],
    tuteurs: [
      { id: 't1', personne: { nom: 'Alice Démo' }, plays: ['ai-agentic-engineering'], capacite: 1, dateDispo: j(-200), expertise: ['AIOps', 'Use case development'], actif: true },
      { id: 't2', personne: { nom: 'Bruno Démo' }, plays: ['ai-agentic-engineering', 'agentic-platforms-architecture'], capacite: 2, dateDispo: j(-100), expertise: ['Architecture & SI integration', 'AI for Data'], actif: true },
      { id: 't3', personne: { nom: 'Chloé Démo' }, plays: ['agent-security'], capacite: 1, dateDispo: j(60), expertise: ['Identity & sécurité'], actif: true },
      { id: 't4', personne: { nom: 'David Démo' }, plays: ['agent-security'], capacite: null, dateDispo: null, expertise: [], actif: true },
      { id: 't5', personne: { nom: 'Emma Démo' }, plays: ['semantic-layer', 'agentic-platforms-architecture'], capacite: 1, dateDispo: j(-50), expertise: ['Semantic assets', 'Data architecture'], actif: true },
      { id: 't6', personne: { nom: 'Farid Démo' }, plays: ['km-unstructured-data'], capacite: 2, dateDispo: j(-10), expertise: ['KM AI-ready'], actif: true },
      { id: 't7', personne: { nom: 'Gaëlle Démo' }, plays: ['harness-engineering'], capacite: 1, dateDispo: j(-10), expertise: ['Agentic loop'], actif: false },
      { id: 't8', personne: { nom: 'Inès Démo' }, plays: ['ai-agentic-engineering'], capacite: null, dateDispo: j(30), expertise: ['AI for Data'], actif: true },
    ],
    sujets: [
      { id: 'su1', titre: "Industrialiser un agent AIOps de détection d'incidents", description: '', playId: 'ai-agentic-engineering', motsCles: ['AIOps'], statut: 'ouvert' },
      { id: 'su2', titre: 'Cas d’usage IA générative pour la donnée', description: '', playId: 'ai-agentic-engineering', motsCles: ['AI for Data', 'Use case development'], statut: 'ouvert' },
      { id: 'su3', titre: 'Benchmark de plateformes agentiques', description: '', playId: 'agentic-platforms-architecture', motsCles: ['Architecture & SI integration'], statut: 'ouvert' },
      { id: 'su4', titre: "Red teaming d'agents IA", description: '', playId: 'agent-security', motsCles: ['Identity & sécurité'], statut: 'ouvert' },
      { id: 'su5', titre: 'Guardrails pour agents en production', description: '', playId: 'agent-security', motsCles: ['Agentic platform'], statut: 'brouillon' },
      { id: 'su6', titre: 'Couche sémantique pour un agent BI', description: '', playId: 'semantic-layer', motsCles: ['Semantic assets'], statut: 'ouvert' },
      { id: 'su7', titre: 'Préparer une base documentaire « AI-ready »', description: '', playId: 'km-unstructured-data', motsCles: ['KM AI-ready'], statut: 'ouvert' },
      { id: 'su8', titre: 'Boucle agentique outillée', description: '', playId: 'harness-engineering', motsCles: ['Agentic loop'], statut: 'ouvert' },
      { id: 'su9', titre: 'Cartographie des risques agentiques', description: '', playId: 'agent-security', motsCles: [], statut: 'cloture' },
      { id: 'su10', titre: 'Évaluer la qualité des réponses d’agents LLM', description: '', playId: 'ai-agentic-engineering', motsCles: ['Use case development'], statut: 'ouvert' },
      { id: 'su11', titre: 'Audit des accès et identités des agents', description: '', playId: 'agent-security', motsCles: ['Identity & sécurité'], statut: 'ouvert' },
    ],
    stagiaires: [
      { id: 'a', prenom: 'Léa', nom: 'Fictif', ecole: 'École A', dateDebut: j(-60), dateFin: j(120) },
      { id: 'b', prenom: 'Malik', nom: 'Fictif', ecole: 'École B', dateDebut: j(3), dateFin: j(180) },
      { id: 'c', prenom: 'Nora', nom: 'Fictif', ecole: 'École A', dateDebut: j(40), dateFin: j(220) },
      { id: 'd', prenom: 'Paul', nom: 'Fictif', ecole: 'École C', dateDebut: j(40), dateFin: j(200) },
      { id: 'e', prenom: 'Rose', nom: 'Fictif', ecole: 'École B', dateDebut: j(90), dateFin: j(270) },
      { id: 'f', prenom: 'Sami', nom: 'Fictif', ecole: 'École C', dateDebut: j(-30), dateFin: j(150) },
      { id: 'g', prenom: 'Théo', nom: 'Fictif', ecole: 'École A', dateDebut: j(70), dateFin: j(250) },
    ],
    stages: [
      { id: 'st1', stagiaireId: 'a', sujetId: 'su1', tuteurId: 't1', statut: 'confirme', conventionGeneree: true },
      { id: 'st2', stagiaireId: 'b', sujetId: 'su3', tuteurId: 't2', statut: 'propose', conventionGeneree: false },
      { id: 'st3', stagiaireId: 'f', sujetId: 'su6', tuteurId: 't5', statut: 'confirme', conventionGeneree: true },
      { id: 'st4', stagiaireId: 'g', sujetId: 'su4', tuteurId: 't3', statut: 'propose', conventionGeneree: false },
    ],
    utilisateurs: [
      { email: 'admin.demo@exemple.fr', nom: 'Admin (démo)', profils: ['admin'], plays: [] },
      { email: 'rh.demo@exemple.fr', nom: 'RH (démo)', profils: ['rh'], plays: [] },
      { email: 'responsable.demo@exemple.fr', nom: 'Responsable de play (démo)', profils: ['responsable'], plays: ['agent-security', 'ai-agentic-engineering'] },
      { email: 'rh.responsable.demo@exemple.fr', nom: 'RH + responsable KM (démo)', profils: ['rh', 'responsable'], plays: ['km-unstructured-data'] },
    ],
  };
}
