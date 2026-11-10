import ModulesPage from '../home/ModulesPage'
export default function ModuleLab() {
  return <section><h3>LABORATORIO DE MÓDULOS</h3><details><summary>Abrir laboratorio de módulos</summary><p>Almacenamiento DEV independiente. No modifica IndexedDB, logros, notificaciones ni etapa clínica.</p><ModulesPage laboratory onBack={() => {}} /></details></section>
}
