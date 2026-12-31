"""
Testa as regras de acesso do banco (paciente, atendente, médico, sem login e servidor)
num Postgres local que imita o Supabase.

Uso (precisa de Postgres 15+ rodando e do pacote psycopg):
    createdb receitas_teste
    python3 supabase/tests/testar_acessos.py "postgresql://postgres@localhost/receitas_teste"

O script recria o banco do zero: stub do Supabase, schema.sql e todas as migrações.
"""
import datetime as dt
import json
import pathlib
import sys
import uuid
from zoneinfo import ZoneInfo

import psycopg

RAIZ = pathlib.Path(__file__).resolve().parents[1]
FORTALEZA = ZoneInfo("America/Fortaleza")
UID = {n: str(uuid.uuid4()) for n in ["pacA", "pacB", "atendente", "medico"]}
falhas: list[str] = []
total = 0


def preparar(dsn: str) -> None:
    with psycopg.connect(dsn, autocommit=True) as c:
        c.execute("drop schema if exists public cascade; drop schema if exists auth cascade; create schema public;")
        for papel in ["anon", "authenticated", "service_role"]:
            c.execute(f"do $$ begin if exists (select 1 from pg_roles where rolname = '{papel}') then execute 'drop owned by {papel}'; end if; end $$;")
        c.execute("drop publication if exists supabase_realtime")
        c.execute((RAIZ / "tests" / "supabase_stub.sql").read_text())
        c.execute((RAIZ / "schema.sql").read_text())
        for m in sorted((RAIZ / "migrations").glob("*.sql")):
            c.execute(m.read_text())
        for nome, u in UID.items():
            c.execute("insert into auth.users (id, email) values (%s, %s)", (u, f"{nome}@teste.local"))
        c.execute("insert into public.equipe values (%s, 'Atendente Teste', 'atendente', null)", (UID["atendente"],))
        c.execute("insert into public.equipe values (%s, 'Dr. Roberto Arcanjo', 'medico', 'CRM-CE 26.155')", (UID["medico"],))


def como(dsn: str, quem: str | None):
    """Conexão que age como o usuário (JWT do Supabase), 'anon' ou 'servidor'."""
    c = psycopg.connect(dsn, autocommit=True)
    if quem == "servidor":
        c.execute("set role service_role")
        c.execute("select set_config('request.jwt.claims', %s, false)", (json.dumps({"role": "service_role"}),))
    elif quem is None:
        c.execute("set role anon")
        c.execute("select set_config('request.jwt.claims', %s, false)", (json.dumps({"role": "anon"}),))
    else:
        c.execute("set role authenticated")
        c.execute("select set_config('request.jwt.claims', %s, false)", (json.dumps({"sub": UID[quem], "role": "authenticated"}),))
    return c


def ok(c, nome, sql, params=None):
    global total
    total += 1
    try:
        cur = c.execute(sql, params)
        return cur.fetchall() if cur.description else cur.rowcount
    except Exception as e:  # noqa: BLE001
        falhas.append(f"[deveria funcionar] {nome}: {str(e).splitlines()[0]}")
        return None


def erro(c, nome, sql, params=None):
    global total
    total += 1
    try:
        cur = c.execute(sql, params)
        linhas = cur.rowcount
        falhas.append(f"[deveria falhar] {nome} (afetou {linhas})")
    except Exception:  # noqa: BLE001
        pass


def igual(nome, valor, esperado):
    global total
    total += 1
    if valor != esperado:
        falhas.append(f"[valor] {nome}: veio {valor!r}, esperado {esperado!r}")


def horario(dias_uteis: int, hora: int, minuto: int = 0) -> dt.datetime:
    d = dt.datetime.now(FORTALEZA).date()
    conta = 0
    while conta < dias_uteis:
        d += dt.timedelta(days=1)
        if d.weekday() < 5 and d.strftime("%m-%d") not in {"01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"}:
            conta += 1
    return dt.datetime(d.year, d.month, d.day, hora, minuto, tzinfo=FORTALEZA)


def sabado() -> dt.datetime:
    d = dt.datetime.now(FORTALEZA).date() + dt.timedelta(days=1)
    while d.weekday() != 5:
        d += dt.timedelta(days=1)
    return dt.datetime(d.year, d.month, d.day, 10, 0, tzinfo=FORTALEZA)


def main(dsn: str) -> None:
    preparar(dsn)
    A, B, T, M = (como(dsn, n) for n in ["pacA", "pacB", "atendente", "medico"])
    anon, srv = como(dsn, None), como(dsn, "servidor")
    tri = json.dumps({"controladoOuAntibiotico": False, "sintomaNovo": False, "mudouDose": False, "observacao": ""})
    reservar = "select reservar_consulta(array[%s]::uuid[], %s, %s)"

    # ── Paciente A: cadastro e remédios
    ok(A, "A se cadastra", "insert into pacientes (usuario_id, nome, whatsapp, nascimento, cpf) values (%s, 'Maria Teste', '85900000010', '1961-04-12', '11111111111')", (UID["pacA"],))
    erro(A, "A cadastra outra pessoa", "insert into pacientes (usuario_id, nome, whatsapp, nascimento, cpf) values (%s, 'Falso', '85900000099', '1970-01-01', '99999999999')", (UID["pacB"],))
    ok(B, "B se cadastra", "insert into pacientes (usuario_id, nome, whatsapp, nascimento, cpf) values (%s, 'José Teste', '85900000011', '1957-09-30', '22222222222')", (UID["pacB"],))
    pacA = ok(A, "A lê o próprio id", "select meu_paciente_id()")[0][0]
    pacB = ok(B, "B lê o próprio id", "select meu_paciente_id()")[0][0]
    igual("A vê só o próprio cadastro", len(ok(A, "A lista pacientes", "select id from pacientes")), 1)
    igual("cadastro cria assinatura vazia", ok(A, "A lê assinatura", "select status from assinaturas")[0][0], "sem_plano")
    igual("cadastro cria boas-vindas", len(ok(A, "A lê mensagens", "select id from mensagens")), 1)

    med = ok(A, "A inclui remédio", "insert into medicamentos (paciente_id, nome, posologia, condicao) values (%s, 'Losartana 50 mg', '1 de 12/12h', 'Pressão alta') returning id", (pacA,))[0][0]
    ok(B, "B inclui remédio", "insert into medicamentos (paciente_id, nome) values (%s, 'Levotiroxina 75 mcg')", (pacB,))
    erro(A, "A inclui remédio na ficha de B", "insert into medicamentos (paciente_id, nome) values (%s, 'X')", (pacB,))
    igual("A não vê remédios de B", len(ok(A, "A lista remédios", "select id from medicamentos")), 1)
    ok(A, "A desativa remédio", "update medicamentos set ativo = false where id = %s", (med,))
    erro(A, "A apaga remédio", "delete from medicamentos where id = %s", (med,))
    ok(A, "A reativa remédio", "update medicamentos set ativo = true where id = %s", (med,))
    erro(A, "A passa remédio para B", "update medicamentos set paciente_id = %s where id = %s", (pacB, med))
    erro(A, "A muda o próprio nome", "update pacientes set nome = 'Outro Nome' where id = %s", (pacA,))
    erro(A, "A muda o próprio CPF", "update pacientes set cpf = '00000000000' where id = %s", (pacA,))
    ok(A, "A atualiza alergias", "update pacientes set alergias = 'Dipirona' where id = %s", (pacA,))
    erro(A, "A apaga o próprio cadastro", "delete from pacientes where id = %s", (pacA,))

    # ── Paciente A: o que só o servidor, a equipe ou o médico faz
    erro(A, "A cria pedido direto", "insert into pedidos (paciente_id, triagem, pagamento) values (%s, '{}', 'avulsa')", (pacA,))
    erro(A, "A cria receita", "insert into receitas (paciente_id, medico_id) values (%s, %s)", (pacA, UID["medico"]))
    erro(A, "A cria pagamento", "insert into pagamentos (paciente_id, valor, descricao, status) values (%s, 0, 'x', 'pago')", (pacA,))
    igual("A não consegue ativar o próprio plano", ok(A, "A tenta ativar plano", "update assinaturas set status = 'ativa' where paciente_id = %s", (pacA,)), 0)
    erro(A, "A escreve como equipe", "insert into mensagens (paciente_id, de, texto) values (%s, 'equipe', 'falso')", (pacA,))
    erro(A, "A escreve na conversa de B", "insert into mensagens (paciente_id, de, texto) values (%s, 'paciente', 'oi')", (pacB,))
    ok(A, "A envia mensagem", "insert into mensagens (paciente_id, de, texto) values (%s, 'paciente', 'Bom dia')", (pacA,))
    igual("A não vê a agenda da equipe", len(ok(A, "A lê equipe_agenda", "select * from equipe_agenda")), 0)
    igual("A não vê contatos", len(ok(A, "A lê equipe_contatos", "select * from equipe_contatos")), 0)
    erro(A, "A registra receita enviada", "select registrar_receita_enviada(gen_random_uuid(), 'memed', now())")
    erro(A, "A confirma o próprio pagamento", "select confirmar_pagamento(gen_random_uuid(), 'pix')")
    erro(A, "A fecha horário da agenda", "insert into agenda_bloqueios (inicio) values (now())")

    # ── Agenda e reserva
    h1 = horario(2, 10)
    ok(M, "médico fecha 13h", "insert into agenda_bloqueios (inicio, criado_por) values (%s, %s)", (horario(2, 13), UID["medico"]))
    erro(A, "A reserva no sábado", reservar, (med, tri, sabado()))
    erro(A, "A reserva às 9h", reservar, (med, tri, horario(2, 9)))
    erro(A, "A reserva às 20h", reservar, (med, tri, horario(2, 20)))
    erro(A, "A reserva às 10h15", reservar, (med, tri, horario(2, 10, 15)))
    erro(A, "A reserva horário fechado", reservar, (med, tri, horario(2, 13)))
    erro(A, "A reserva sem remédio", "select reservar_consulta(array[]::uuid[], %s, %s)", (tri, h1))
    erro(A, "A pede consulta sem sintomas", "select reservar_consulta(array[]::uuid[], '{}', %s, 'avulsa', 'consulta')", (h1,))
    erro(A, "A pede tipo inválido", "select reservar_consulta(array[%s]::uuid[], %s, %s, 'avulsa', 'outro')", (med, tri, h1))
    erro(A, "A usa plano sem ter plano", "select reservar_consulta(array[%s]::uuid[], %s, %s, 'plano')", (med, tri, h1))
    conA = ok(A, "A reserva avulsa às 10h", reservar, (med, tri, h1))[0][0]
    igual("pedido aguarda pagamento", ok(A, "A lê pedido", "select status from pedidos")[0][0], "aguardando_pagamento")
    igual("consulta fica reservada", ok(A, "A lê consulta", "select status from consultas")[0][0], "reservada")
    prazo = ok(A, "A lê prazo", "select extract(epoch from reservado_ate - now()) / 60 from pedidos")[0][0]
    igual("reserva vale 2 horas", 118 <= float(prazo) <= 120, True)
    igual("cobrança de R$ 39 pendente", ok(A, "A lê pagamentos", "select valor::text, status from pagamentos")[0], ("39.00", "pendente"))
    erro(A, "A reserva segunda consulta aberta", reservar, (med, tri, horario(2, 11)))
    medB = ok(B, "B lê remédio", "select id from medicamentos")[0][0]
    erro(A, "A reserva com remédio de B", reservar, (medB, tri, horario(2, 11)))
    erro(B, "B reserva horário ocupado", reservar, (medB, tri, h1))
    igual("B vê ocupados sem dados de A", len(ok(B, "B lê horários ocupados", "select * from horarios_ocupados(now(), now() + interval '30 days')")), 2)
    igual("B não vê a consulta de A", len(ok(B, "B lista consultas", "select id from consultas")), 0)
    erro(anon, "sem login vê horários", "select * from horarios_ocupados(now(), now() + interval '30 days')")

    # ── Atendente
    igual("atendente não vê ficha", len(ok(T, "atendente lê pacientes", "select * from pacientes")), 0)
    igual("atendente não vê remédios", len(ok(T, "atendente lê remédios", "select * from medicamentos")), 0)
    igual("atendente não vê triagem", len(ok(T, "atendente lê pedidos", "select * from pedidos")), 0)
    agenda = ok(T, "atendente lê equipe_agenda", "select pedido_id, pedido_status from equipe_agenda")
    igual("atendente vê reserva aguardando pagamento", [a[1] for a in agenda], ["aguardando_pagamento"])
    pedA = agenda[0][0]
    for v in ["equipe_agenda", "equipe_contatos", "equipe_entregas"]:
        colunas = [d.name for d in T.execute(f"select * from {v} limit 1").description]
        igual(f"{v} sem CPF, alergia, nascimento, triagem ou remédios", any(c in colunas for c in ["cpf", "alergias", "nascimento", "triagem", "medicamento_ids", "itens", "observacao"]), False)
    igual("atendente vê contatos", len(ok(T, "atendente lê contatos", "select * from equipe_contatos")), 2)
    igual("atendente vê cobranças", len(ok(T, "atendente lê pagamentos", "select * from pagamentos")), 1)
    erro(T, "atendente registra link antes do pagamento", "select registrar_link_enviado(%s)", (conA,))
    igual("atendente marca pago direto na tabela não altera nada", ok(T, "atendente marca pago direto na tabela", "update pagamentos set status = 'pago' where pedido_id = %s", (pedA,)), 0)
    igual("atendente muda consulta direto não altera nada", ok(T, "atendente muda consulta direto", "update consultas set status = 'agendada' where id = %s", (conA,)), 0)
    igual("tabela de consulta não muda sem a função", ok(srv, "servidor lê consulta", "select status from consultas where id = %s", (conA,))[0][0], "reservada")
    erro(T, "atendente marca pago com forma inválida", "select confirmar_pagamento(%s, 'boleto')", (pedA,))
    ok(T, "atendente marca pago (Pix)", "select confirmar_pagamento(%s, 'pix')", (pedA,))
    igual("pago confirma a consulta", ok(A, "A lê consulta", "select status from consultas")[0][0], "agendada")
    igual("pagamento registrado", ok(A, "A lê pagamento", "select status, metodo from pagamentos")[0], ("pago", "pix"))
    igual("A recebe aviso de confirmação", len(ok(A, "A lê avisos", "select id from notificacoes where titulo = 'Consulta confirmada'")), 1)
    erro(T, "atendente marca pago duas vezes", "select confirmar_pagamento(%s, 'pix')", (pedA,))
    ok(T, "atendente registra link enviado", "select registrar_link_enviado(%s)", (conA,))
    ok(T, "atendente fecha horário", "insert into agenda_bloqueios (inicio, criado_por) values (%s, %s)", (horario(2, 14), UID["atendente"]))
    ok(T, "atendente responde paciente", "insert into mensagens (paciente_id, de, texto) values (%s, 'equipe', 'Olá, Maria!')", (pacA,))
    ok(T, "atendente marca conversa como lida", "update mensagens set lida_pela_equipe = true where paciente_id = %s and de = 'paciente'", (pacA,))
    erro(T, "atendente edita texto da mensagem", "update mensagens set texto = 'alterado' where paciente_id = %s", (pacA,))
    erro(T, "atendente apaga mensagem", "delete from mensagens where paciente_id = %s", (pacA,))
    erro(T, "atendente registra receita enviada", "select registrar_receita_enviada(%s, 'memed', now())", (pedA,))
    erro(T, "atendente cria receita direto", "insert into receitas (paciente_id, medico_id) values (%s, %s)", (pacA, UID["atendente"]))
    erro(T, "atendente registra não renovação", "select nao_renovar(%s, 'x')", (pedA,))
    igual("atendente altera cadastro não altera nada", ok(T, "atendente altera cadastro", "update pacientes set whatsapp = '85911111111' where id = %s", (pacA,)), 0)
    igual("aviso de mensagem chega ao paciente", len(ok(A, "A lê avisos", "select id from notificacoes where titulo = 'Nova mensagem da equipe'")), 1)

    # ── Médico
    igual("médico vê todas as fichas", len(ok(M, "médico lê pacientes", "select cpf, alergias from pacientes")), 2)
    igual("médico vê triagem", len(ok(M, "médico lê pedidos", "select triagem from pedidos")), 1)
    erro(M, "médico anexa PDF de outra pasta", "select registrar_receita_enviada(%s, 'memed', now(), '', %s)", (pedA, f"{pacB}/x.pdf"))
    enviada = dt.datetime.now(FORTALEZA).replace(microsecond=0)
    erro(M, "médico registra sem dizer a plataforma", "select registrar_receita_enviada(%s, null, now())", (pedA,))
    erro(M, "médico registra plataforma fora da lista", "select registrar_receita_enviada(%s, 'outra', now())", (pedA,))
    rx = ok(M, "médico registra receita enviada (Mevo)", "select registrar_receita_enviada(%s, 'mevo', %s, 'Enviada no WhatsApp', %s)", (pedA, enviada, f"{pacA}/receita.pdf"))[0][0]
    igual("plataforma registrada", ok(M, "médico lê plataforma", "select plataforma from receitas where id = %s", (rx,))[0][0], "mevo")
    igual("pedido fechado como enviada", ok(M, "médico lê pedido", "select status from pedidos where id = %s", (pedA,))[0][0], "receita_enviada")
    igual("consulta realizada", ok(M, "médico lê consulta", "select status from consultas where id = %s", (conA,))[0][0], "realizada")
    erro(M, "médico registra de novo o mesmo pedido", "select registrar_receita_enviada(%s, 'memed', now())", (pedA,))
    erro(M, "médico cria receita em nome de outro", "insert into receitas (paciente_id, medico_id) values (%s, %s)", (pacA, UID["atendente"]))
    ok(M, "médico corrige observação", "update receitas set observacao = 'Reenviada por e-mail' where id = %s", (rx,))
    ok(M, "médico troca o PDF", "select anexar_pdf_receita(%s, %s)", (rx, f"{pacA}/receita-v2.pdf"))
    erro(M, "médico troca paciente da receita", "update receitas set paciente_id = %s where id = %s", (pacB, rx))
    erro(M, "médico apaga receita", "delete from receitas where id = %s", (rx,))
    erro(M, "médico apaga paciente", "delete from pacientes where id = %s", (pacB,))
    erro(M, "médico apaga remédio", "delete from medicamentos where id = %s", (med,))
    ok(M, "médico corrige nome", "update pacientes set nome = 'José Teste Lima' where id = %s", (pacB,))
    igual("atendente vê a entrega", ok(T, "atendente lê entregas", "select pdf_path from equipe_entregas")[0][0], f"{pacA}/receita-v2.pdf")
    igual("atendente não vê receita completa", len(ok(T, "atendente lê receitas", "select * from receitas")), 0)

    # ── Paciente depois da consulta
    igual("A vê a receita enviada", ok(A, "A lê receitas", "select pdf_path from receitas")[0][0], f"{pacA}/receita-v2.pdf")
    igual("B não vê a receita de A", len(ok(B, "B lê receitas", "select * from receitas")), 0)
    ok(A, "A marca aviso como lido", "update notificacoes set lida = true where paciente_id = %s", (pacA,))
    erro(A, "A muda texto do aviso", "update notificacoes set texto = 'x' where paciente_id = %s", (pacA,))

    # ── Não renovada
    conB = ok(B, "B reserva", reservar, (medB, tri, horario(3, 11)))[0][0]
    pedB = ok(srv, "servidor lê pedido de B", "select pedido_id from consultas where id = %s", (conB,))[0][0]
    erro(M, "médico registra conduta antes do pagamento", "select nao_renovar(%s, 'x')", (pedB,))
    ok(T, "atendente marca pago (cartão)", "select confirmar_pagamento(%s, 'cartao')", (pedB,))
    erro(M, "médico não renova sem motivo", "select nao_renovar(%s, '  ')", (pedB,))
    ok(M, "médico registra não renovada", "select nao_renovar(%s, 'Pressão descontrolada: procurar consulta presencial.', now())", (pedB,))
    igual("B vê o motivo", ok(B, "B lê pedido", "select status, motivo_nao_renovado from pedidos")[0][0], "nao_renovado")

    # ── Reserva sem pagamento é liberada após 2 horas
    h4 = horario(3, 15)
    conA2 = ok(A, "A reserva de novo", reservar, (med, tri, h4))[0][0]
    pedA2 = ok(srv, "servidor lê pedido novo", "select pedido_id from consultas where id = %s", (conA2,))[0][0]
    ok(srv, "simula 2h passadas", "update pedidos set reservado_ate = now() - interval '1 minute' where id = %s", (pedA2,))
    igual("horário vencido some dos ocupados", any(r[0] == h4 for r in ok(B, "B lê ocupados", "select * from horarios_ocupados(now(), now() + interval '30 days')")), False)
    conB2 = ok(B, "B reserva o horário liberado", reservar, (medB, tri, h4))
    igual("B conseguiu o horário", conB2 is not None, True)
    igual("pedido de A expirou", ok(A, "A lê pedido", "select status from pedidos where id = %s", (pedA2,))[0][0], "expirado")
    igual("consulta de A expirou", ok(A, "A lê consulta", "select status from consultas where id = %s", (conA2,))[0][0], "expirada")
    igual("cobrança de A cancelada", ok(A, "A lê cobrança", "select status from pagamentos where pedido_id = %s", (pedA2,))[0][0], "estornado")
    erro(T, "pago tardio com horário já tomado", "select confirmar_pagamento(%s, 'pix')", (pedA2,))
    h5 = horario(4, 16)
    conA3 = ok(A, "A reserva outro horário", reservar, (med, tri, h5))[0][0]
    pedA3 = ok(srv, "servidor lê pedido 3", "select pedido_id from consultas where id = %s", (conA3,))[0][0]
    ok(srv, "simula 2h passadas de novo", "update pedidos set reservado_ate = now() - interval '1 minute' where id = %s", (pedA3,))
    ok(T, "painel expira reservas", "select expirar_reservas()")
    ok(T, "pago tardio com horário livre confirma", "select confirmar_pagamento(%s, 'pix')", (pedA3,))
    igual("consulta tardia confirmada", ok(A, "A lê consulta 3", "select status from consultas where id = %s", (conA3,))[0][0], "agendada")
    ok(A, "A remarca", "select remarcar_consulta(%s, %s)", (conA3, horario(4, 17)))
    erro(B, "B cancela consulta de A", "select cancelar_consulta(%s)", (conA3,))
    ok(A, "A cancela a própria consulta", "select cancelar_consulta(%s)", (conA3,))

    # ── Consulta de quadro novo (ex.: avaliar antibiótico), sem remédio de uso contínuo
    ok(B, "B cancela a reserva aberta", "select cancelar_consulta(%s)", (conB2[0][0],))
    tri_c = json.dumps({"sintomas": "Dor de garganta e febre", "inicio": "1-3 dias", "febre": True, "alergias": "Dipirona"})
    conC = ok(B, "B pede consulta de quadro novo", "select reservar_consulta(array[]::uuid[], %s, %s, 'avulsa', 'consulta')", (tri_c, horario(4, 11)))[0][0]
    igual("pedido é do tipo consulta", ok(B, "B lê tipo", "select pe.tipo from pedidos pe join consultas c on c.pedido_id = pe.id where c.id = %s", (conC,))[0][0], "consulta")
    igual("atendente vê o tipo sem a triagem", ok(T, "atendente lê tipo", "select tipo from equipe_agenda where consulta_id = %s", (conC,))[0][0], "consulta")
    ok(B, "B cancela a consulta de quadro novo", "select cancelar_consulta(%s)", (conC,))

    # ── Plantão com comprovante (31/12/2026): sem horário, consulta começa agora
    plantao = "select pedir_plantao(array[]::uuid[], %s, 'consulta', %s)"
    erro(B, "B pede plantão sem comprovante", plantao, (tri_c, ""))
    erro(B, "B usa comprovante na pasta de A", plantao, (tri_c, f"{pacA}/comp.jpg"))
    conP = ok(B, "B pede plantão com comprovante", plantao, (tri_c, f"{pacB}/comp.jpg"))[0][0]
    erro(B, "B pede outro plantão com um em andamento", plantao, (tri_c, f"{pacB}/comp2.jpg"))
    igual("plantão fica aguardando a equipe", ok(B, "B lê status do plantão", "select pe.status from pedidos pe join consultas c on c.pedido_id = pe.id where c.id = %s", (conP,))[0][0], "aguardando_pagamento")
    ok(srv, "reserva antiga vence", "update pedidos set reservado_ate = now() - interval '1 minute' where status = 'aguardando_pagamento' and comprovante_path is null")
    ok(T, "atendente roda expiração", "select expirar_reservas()")
    igual("plantão com comprovante não expira", ok(B, "B relê status do plantão", "select pe.status from pedidos pe join consultas c on c.pedido_id = pe.id where c.id = %s", (conP,))[0][0], "aguardando_pagamento")
    igual("atendente vê o comprovante", ok(T, "atendente lê comprovante", "select comprovante_path from equipe_agenda where consulta_id = %s", (conP,))[0][0], f"{pacB}/comp.jpg")
    pedP = ok(T, "atendente lê pedido do plantão", "select pedido_id from equipe_agenda where consulta_id = %s", (conP,))[0][0]
    ok(T, "atendente confirma o pagamento do plantão", "select confirmar_pagamento(%s, 'pix')", (pedP,))
    igual("plantão pago avisa a fila, sem horário", len(ok(B, "B lê mensagem do plantão pago", "select id from mensagens where texto like 'Pagamento confirmado! Você está na fila%%'")), 1)
    erro(anon, "sem login pede plantão", plantao, (tri_c, "x/comp.jpg"))
    ok(B, "B cancela o plantão", "select cancelar_consulta(%s)", (conP,))

    # ── Plano (fica pronto para quando o Asaas entrar)
    ok(srv, "gateway ativa o plano de A", "update assinaturas set status = 'ativa', plano = 'mensal' where paciente_id = %s", (pacA,))
    h6 = horario(5, 10)
    con6 = ok(A, "A usa o plano", "select reservar_consulta(array[%s]::uuid[], %s, %s, 'plano')", (med, tri, h6))[0][0]
    igual("plano marca direto", ok(A, "A lê consulta do plano", "select status from consultas where id = %s", (con6,))[0][0], "agendada")
    ped6 = ok(srv, "servidor lê pedido 6", "select pedido_id from consultas where id = %s", (con6,))[0][0]
    ok(M, "médico registra a do plano", "select registrar_receita_enviada(%s, 'memed', now())", (ped6,))
    h7 = h6.replace(hour=11)
    if h7.month == h6.month:
        erro(A, "A usa o plano 2x no mesmo mês", "select reservar_consulta(array[%s]::uuid[], %s, %s, 'plano')", (med, tri, h7))

    # ── Comunidade: equipe escreve, só o médico publica
    fila = "select count(*) from publicacoes where status = 'aguardando'"
    igual("modelos entram na fila, não no ar", ok(M, "médico conta a fila", fila)[0][0], 6)
    igual("nada publicado sem aprovação", len(ok(anon, "visitante lê o feed", "select * from publicacoes_publicas")), 0)
    texto = {"tema": "Saúde", "titulo": "Beba água", "resumo": "Resumo de teste da equipe.", "topicos": ["Um", " ", "Dois"], "fonteNome": "Fonte", "fonteUrl": "https://exemplo.org/x", "capa": "guardar", "imagem": ""}
    salva = "select salvar_publicacao(%s, %s, %s)"
    decide = "select decidir_publicacao(%s, %s, %s, %s)"
    pub = ok(T, "atendente envia publicação", salva, (None, json.dumps(texto), True))[0][0]
    ver = lambda: ok(M, "médico lê versão", "select versao, status, topicos from publicacoes where id = %s", (pub,))[0]
    igual("fica aguardando, sem ponto vazio", ver()[1:], ("aguardando", ["Um", "Dois"]))
    erro(T, "atendente publica", decide, (pub, ver()[0], "publicar", ""))
    erro(T, "atendente publica direto na tabela", "update publicacoes set status = 'publicada' where id = %s", (pub,))
    erro(T, "atendente insere já publicada", "insert into publicacoes (tema, titulo, resumo, status) values ('Saúde', 'Título', 'Resumo longo', 'publicada')")
    erro(M, "médico grava direto na tabela", "update publicacoes set titulo = 'Outro título' where id = %s", (pub,))
    for quem, c in (("paciente", A), ("visitante", anon)):
        erro(c, f"{quem} escreve", salva, (None, json.dumps(texto), True))
        erro(c, f"{quem} publica", decide, (pub, ver()[0], "publicar", ""))
        erro(c, f"{quem} grava pela visão", "update publicacoes_publicas set titulo = 'Invadido'")
    igual("paciente não vê a fila", len(ok(A, "paciente lê a tabela", "select id from publicacoes")), 0)
    erro(anon, "visitante lê a tabela", "select id from publicacoes")
    erro(T, "envia sem fonte", salva, (None, json.dumps({**texto, "fonteNome": ""}), True))
    erro(T, "link perigoso na fonte", salva, (None, json.dumps({**texto, "fonteUrl": "javascript:alert(1)"}), True))
    erro(T, "imagem de fora do bucket", salva, (None, json.dumps({**texto, "imagem": "https://x.com/a.jpg"}), True))
    velha = ver()[0]
    ok(T, "atendente corrige na fila", salva, (pub, json.dumps({**texto, "titulo": "Beba mais água"}), True))
    erro(M, "médico aprova versão antiga", decide, (pub, velha, "publicar", ""))
    erro(M, "devolve sem motivo", decide, (pub, ver()[0], "devolver", ""))
    ok(M, "médico devolve", decide, (pub, ver()[0], "devolver", "Trocar a fonte"))
    erro(M, "publica devolvida", decide, (pub, ver()[0], "publicar", ""))
    ok(T, "atendente reenvia", salva, (pub, json.dumps(texto), True))
    ok(M, "médico publica", decide, (pub, ver()[0], "publicar", ""))
    igual("visitante lê a publicada", len(ok(anon, "visitante lê o feed 2", "select id from publicacoes_publicas")), 1)
    igual("paciente lê a publicada", len(ok(A, "paciente lê o feed", "select id from publicacoes_publicas")), 1)
    erro(T, "atendente altera publicada", salva, (pub, json.dumps(texto), True))
    ok(M, "médico altera publicada", salva, (pub, json.dumps(texto), True))
    igual("alterada sai do ar", len(ok(anon, "visitante lê o feed 3", "select id from publicacoes_publicas")), 0)
    ok(M, "médico publica de novo", decide, (pub, ver()[0], "publicar", ""))
    ok(M, "médico tira do ar", decide, (pub, ver()[0], "tirar", ""))
    igual("tirada do ar some", len(ok(anon, "visitante lê o feed 4", "select id from publicacoes_publicas")), 0)
    erro(M, "médico apaga", "delete from publicacoes where id = %s", (pub,))
    erro(srv, "servidor apaga publicação", "delete from publicacoes where id = %s", (pub,))

    # ── Sem login e servidor
    erro(anon, "sem login lê pacientes", "select * from pacientes")
    erro(anon, "sem login lê receitas", "select * from receitas")
    erro(anon, "sem login lê agenda", "select * from equipe_agenda")
    erro(anon, "sem login reserva", "select reservar_consulta(array[]::uuid[], '{}', now())")
    erro(anon, "verificação pública foi removida", "select * from verificar_receita('RX-1')")
    erro(srv, "servidor apaga receita", "delete from receitas where id = %s", (rx,))
    erro(srv, "servidor apaga remédio", "delete from medicamentos where id = %s", (med,))
    erro(srv, "servidor esvazia mensagens", "truncate mensagens cascade")

    for c in (A, B, T, M, anon, srv):
        c.close()

    print(f"{total - len(falhas)} de {total} verificações passaram.")
    for f in falhas:
        print("  FALHOU", f)
    sys.exit(1 if falhas else 0)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "postgresql://postgres@localhost/receitas_teste")
