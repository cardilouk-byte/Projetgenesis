export const actionLabels: Record<string, string> = {
  'project.created': 'Projet créé',
  'project.opened': 'Projet ouvert',
  'file.created': 'Fichier créé',
  'folder.created': 'Dossier créé',
  'file.updated': 'Fichier modifié',
  'file.renamed': 'Fichier renommé',
  'folder.renamed': 'Dossier renommé',
  'file.deleted': 'Fichier supprimé',
  'folder.deleted': 'Dossier supprimé',
}

export function actionLabel(action: string): string {
  return actionLabels[action] ?? action
}
