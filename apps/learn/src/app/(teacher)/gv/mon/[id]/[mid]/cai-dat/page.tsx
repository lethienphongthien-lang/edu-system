import { deleteModule, updateModuleMeta } from "@/actions/teacher";
import { ModuleMeta } from "@/components/ModuleMeta";
import { DeleteForm } from "@/components/ui";
import { KIND_LABEL, getModule } from "@/lib/owned";
import { ModuleHead } from "../ModuleHead";

export const dynamic = "force-dynamic";

export default async function ModuleSettings({ params }: { params: Promise<{ id: string; mid: string }> }) {
  const { id, mid } = await params;
  const { subject: s, module: m } = await getModule(id, mid);
  return (
    <>
      <ModuleHead sid={id} mid={mid} subject={s.name} title={m.title} kind={KIND_LABEL[m.kind]} active="cai-dat" />
      <div>
        <ModuleMeta kind={m.kind} title={m.title} desc={m.descr} speakLang={m.config.speakLang} visible={m.config.visible !== false} save={updateModuleMeta.bind(null, id, mid)} />
        <h2 className="ui-section">Vùng nguy hiểm</h2>
        <div className="vx-card"><p style={{ marginTop: 0 }}>Xoá mô-đun sẽ xoá toàn bộ {m.content.length} mục bên trong. Không thể khôi phục.</p>
          <DeleteForm action={deleteModule.bind(null, id, mid)} confirm={`Xoá mô-đun “${m.title}” và toàn bộ nội dung?`} label="Xoá mô-đun" /></div>
      </div>
    </>
  );
}
