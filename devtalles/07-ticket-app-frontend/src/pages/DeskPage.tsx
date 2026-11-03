import { useNavigate, useParams } from "react-router-dom";
import { BigTicket } from "../components/BigTicket";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { Panel } from "../components/Panel";
import { TicketCard } from "../components/TicketCard";
import type { Ticket } from "../types/ticket";
import { useSocketTicket } from "../hooks/useSocketTicket";
import { useCallback, useEffect, useState } from "react";
import type { ServerMessage } from "../types/socket-message.type";

export function DeskPage() {
	const navigate = useNavigate();

	// este param teine que ser el mismo nombre que le has puesto al route. en este caso deskNumber
	const { deskNumber: desk } = useParams();
	if (!desk) return;

	// transformamos el desk que viene como string a un number porqey el requesNextTicket requiere un
	// deskNUmber como number
	let deskNumber = Number(desk);

	const { getQueueState, subscribeToMessage, requestNextTicket } =
		useSocketTicket();

	const [currentServing, setCurrentServing] = useState<Ticket | undefined>(
		undefined,
	);
	const [lastServedForDesk, setLastServedForDesk] = useState<Ticket[]>([]);

	const [queueCount, setQueueCount] = useState<number>(0);
	const isServing = Boolean(currentServing);

	const hasQueue = queueCount > 0;

	const handleResponse = useCallback((response: ServerMessage) => {
		switch (response.type) {
			case "QUEUE_STATE": {
				setQueueCount(response.payload.state.pendingTotal.combined);
				break;
			}

			case "NEXT_TICKET_ASSIGNED": {
				const { ticket } = response.payload;

				setCurrentServing(ticket); // muestras el ticket en pantalla

				if (ticket) {
					// esto es para mostrar el componente los últimos tiques que hay y siempre
					// qu haya un nuevo ticket lo añadimos y esparces los tickets que ya tenías
					setLastServedForDesk((prev) => [ticket, ...prev]);
				}
				break;
			}

			case "QUEUE_EMPTY": {
				alert("There is not ticket on queue");
				break;
			}
		}
	}, []);

	// si navegas de forma interna (navegador) o por ejemplo como lo haría astro
	// y no recargar el navegador, este effect no se dispara por lo que no hay una reconexión
	useEffect(() => {
		return subscribeToMessage(handleResponse);
	}, [handleResponse, subscribeToMessage]);

	// esta es una solución RÁPIDA para solucionar el problema de la navegación interna
	// del navegador o del ClientRoute de astro.
	// una mejor opción sería usar por ejmplo Zustand o un gestor de estado que escuche eso
	useEffect(() => {
		if (queueCount === 0) {
			getQueueState();
		}
	}, [getQueueState, queueCount]);

	function handleChangeDesk() {
		navigate("/desk/select");
	}

	return (
		<div className="space-y-6">
			<PageHeader
				title="Escritorio de atención"
				description="Pantalla del operador: toma el siguiente ticket, atiende y finaliza."
			/>

			<div className="grid gap-6 lg:grid-cols-5">
				<div className="lg:col-span-2">
					<Panel
						title="Control"
						description="Componentes típicos del operador."
						footer={
							<div className="flex flex-col gap-2 sm:flex-row">
								<Button
									type="button"
									className="w-full sm:w-auto"
									onClick={() => requestNextTicket(deskNumber, false)}
								>
									Tomar siguiente ticket
								</Button>
								<Button
									type="button"
									className="w-full sm:w-auto bg-amber-800/25 text-amber-500"
									onClick={() => requestNextTicket(deskNumber, true)}
								>
									Tomar siguiente ticket (normal)
								</Button>
								<Button
									type="button"
									variant="secondary"
									className="w-full sm:w-auto"
									disabled
								>
									Finalizar atención
								</Button>
							</div>
						}
					>
						<div className="flex items-center justify-between gap-3 rounded-2xl bg-white/3 p-4 ring-1 ring-white/10">
							<div>
								<div className="text-xs font-semibold tracking-wide text-white/60">
									Escritorio
								</div>
								<div className="mt-1 text-lg font-semibold tracking-tight text-white">
									#{deskNumber}
								</div>
							</div>
							<Button
								type="button"
								variant="secondary"
								onClick={handleChangeDesk}
							>
								Cambiar
							</Button>
						</div>

						<div className="mt-5 rounded-2xl bg-white/3 p-4 ring-1 ring-white/10">
							<div className="text-xs font-semibold text-white/60">Estado</div>
							<div className="mt-1 text-sm text-white/75">
								{isServing
									? "Atendiendo ahora."
									: hasQueue
										? "Listo para tomar el siguiente ticket."
										: "No hay tickets en la cola."}
							</div>
							<div className="mt-3 text-xs text-white/60">
								En cola:{" "}
								<span className="font-semibold text-white/80">
									{queueCount}
								</span>
							</div>
						</div>
					</Panel>
				</div>

				<div className="lg:col-span-3 space-y-6">
					<BigTicket ticket={currentServing ?? null} />

					<Panel
						title="Últimos atendidos en este escritorio"
						description="Máximo 8 para lectura rápida."
					>
						{lastServedForDesk === null ? (
							<div className="rounded-2xl bg-white/3 p-4 text-sm text-white/65 ring-1 ring-white/10">
								No hay tickets recientes para este escritorio.
							</div>
						) : (
							<div className="grid gap-3 sm:grid-cols-2">
								{lastServedForDesk.map((ticket) => (
									<TicketCard
										key={ticket.id}
										ticket={ticket}
									/>
								))}
							</div>
						)}
					</Panel>
				</div>
			</div>
		</div>
	);
}
