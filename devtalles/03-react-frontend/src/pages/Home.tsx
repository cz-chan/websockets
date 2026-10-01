import { use, useEffect, useState } from "react";

import { Bar } from "react-chartjs-2";

import {
	Chart as ChartJS,
	CategoryScale,
	LinearScale,
	BarElement,
	Title,
	Tooltip,
	Legend,
	ChartOptions,
	ChartData,
} from "chart.js";

import { Kitchen } from "../types/home/kitchen.type.ts";
import { KitchenItem } from "../components/KitchenItem.tsx";
import { SocketResponse, WebsocketContext } from "../context/WSContext.tsx";

ChartJS.register(
	CategoryScale,
	LinearScale,
	BarElement,
	Title,
	Tooltip,
	Legend,
);

const KITCHEN_COLORS = [
	{ bg: "rgba(220, 53, 69, 0.2)", border: "rgb(220, 53, 69)" },
	{ bg: "rgba(0, 123, 255, 0.2)", border: "rgb(0, 123, 255)" },
	{ bg: "rgba(40, 167, 69, 0.2)", border: "rgb(40, 167, 69)" },
	{ bg: "rgba(255, 193, 7, 0.2)", border: "rgb(255, 193, 7)" },
	{ bg: "rgba(255, 152, 0, 0.2)", border: "rgb(255, 152, 0)" },
	{ bg: "rgba(153, 102, 255, 0.2)", border: "rgb(153, 102, 255)" },
	{ bg: "rgba(75, 192, 192, 0.2)", border: "rgb(75, 192, 192)" },
	{ bg: "rgba(255, 99, 132, 0.2)", border: "rgb(255, 99, 132)" },
];

/* ya no hace falta porque siempre va a fluir desde el backend
const KITCHENS = [
	{ id: "1", name: "ITALIAN", votes: 35 },
	{ id: "2", name: "SPANISH", votes: 42 },
	{ id: "3", name: "KOREAN", votes: 28 },
	{ id: "4", name: "MEXICAN", votes: 23 },
	{ id: "5", name: "INDIAN", votes: 15 },
	{ id: "6", name: "CHINESE", votes: 28 },
	{ id: "7", name: "JAPANESE", votes: 23 },
	{ id: "8", name: "FRENCH", votes: 15 },
];


const initialKitchens: Kitchen[] = KITCHENS.map((kitchen, index) => ({
	...kitchen,
	borderColor: KITCHEN_COLORS[index].border,
	color: KITCHEN_COLORS[index].bg,
}));
 */

/*
 const chartData: ChartData<"bar"> = {
 	labels: KITCHENS.map((kitchen) => kitchen.name),
 	datasets: [
 		{
 			data: KITCHENS.map((kitchen) => kitchen.votes),
 			backgroundColor: KITCHEN_COLORS.map((color) => color.bg),
 			borderColor: KITCHEN_COLORS.map((color) => color.border),
 			borderWidth: 2,
 		},
 	],
 };

 const config = {
 	type: "bar",
 	data: chartData,
 	options: chartOptions,
 };
 */

// lo que no renderizas colocalo SIEMPRE fuera del functional component
const chartOptions: ChartOptions<"bar"> = {
	responsive: true,
	plugins: {
		legend: {
			display: false,
		},
		title: {
			display: true,
			text: "Votos por Partido Político",
			color: "white",
			font: { size: 16 },
		},
	},
	scales: {
		y: {
			beginAtZero: true,
			title: {
				display: true,
				text: "Votes Count",
				color: "rgba(255, 255, 255, 0.7)",
			},
			ticks: { color: "rgba(255, 255, 255, 0.7)" },
			grid: { color: "rgba(255, 255, 255, 0.1)" },
		},
		x: {
			title: {
				display: true,
				text: "World Kitchens",
				color: "rgba(255, 255, 255, 0.7)",
				font: { size: 16, weight: 600 },
			},
			ticks: { color: "rgba(255, 255, 255, 0.7)" },
			grid: { color: "rgba(255, 255, 255, 0.1)" },
		},
	},
};

export const Home = () => {
	// conectamos el contexto del socket a react
	const { status, lastMessage, send } = use(WebsocketContext);

	// creación de los componentes
	const [kitchens, setKitchens] = useState<Kitchen[]>([]);
	// const [kitchens, setKitchens] = useState<Kitchen[]>(initialKitchens);

	const handleLastMessage = (message: SocketResponse) => {
		const { type, payload } = message;

		switch (type) {
			case "KITCHEN_LIST": {
				setKitchens(payload as Kitchen[]);

				break;
			}

			// como en ambos casos devuelve la kitchen actualizada, se pueden juntar en uno
			case "KITCHEN_UPDATED":
			case "VOTES_UPDATED": {
				const updatedKitchen = message.payload as Kitchen;

				setKitchens((previous) => {
					return previous.map((kitchen) => {
						return kitchen.id === updatedKitchen.id ? updatedKitchen : kitchen;
					});
				});

				break;
			}

			case "KITCHEN_ADDED": {
				const newKitchen = message.payload as Kitchen;

				setKitchens((prev) => [...prev, newKitchen]);

				break;
			}

			case "KITCHEN_DELETED": {
				const removedKitchen = message.payload as Kitchen;

				setKitchens((prev) =>
					prev.filter((kitchen) => kitchen.id !== removedKitchen.id),
				);

				break;
			}

			case "ERROR": {
				console.warn("server error:", payload);
				break;
			}

			default:
				console.warn(`unknown type: ${type}`);
		}
	};

	// conexión del handleMessage con el lastMessage
	useEffect(() => {
		// hay bucle cuando el effect actualiza un estado que, directa o indirectamente,
		// acaba cambiando alguna de sus propias dependencias
		if (lastMessage) {
			handleLastMessage(lastMessage);
		}

		return () => {};
	}, [lastMessage]);

	const updateKitchenName = (id: string, newName: string) => {
		// console.log({ id, newName });

		// enviar al socket aquello que necesita para hacer el evento de UPDATE_KITCHEN
		send({
			// por como tengo estructurada mi app, no puedo modificar el nombre de una cocina ni añadirle nombre
			type: "UPDATE_KITCHEN",
			payload: {
				id: id,
				name: newName,
			},
		});

		// de esta forma lo cambias localmente pero no disparas el ws para que se cambie en el server
		// si la kitchen tiene el mismo id, cambia el nombre sino, lo dejas tal cual
		// setKitchens((previous) =>
		// 	previous.map((kitchen) =>
		// 		kitchen.id === id ? { ...kitchen, name: newName } : kitchen,
		// 	),
		// );
	};
	const updateKitchenVotes = (id: string, value: number) => {
		// console.log({ id, value });
		const type = value > 0 ? "INCREMENT_VOTE" : "DECREMENT_VOTE";

		send({
			type: type,
			payload: { id: id },
		});

		// setKitchens((previous) =>
		// 	previous.map((kitchen) =>
		// 		kitchen.id === id
		// 			? { ...kitchen, votes: Math.max(0, kitchen.votes + value) }
		// 			: kitchen,
		// 	),
		// );
	};
	const addKitchen = () => {
		const setKitchenColor =
			KITCHEN_COLORS[kitchens.length % KITCHEN_COLORS.length];

		// esta está siendo escrita desde el front (el color tb pero bueno) y al hacer el payload
		// const newKitchen: Kitchen = {
		// 	id: `b67071ae-75f5-423d-9e33-d92495305186`, // necesito crear los ids desde el backend
		// 	name: `add new kitchen name`,
		// 	votes: 0,
		// 	color: setKitchenColor.bg,
		// 	borderColor: setKitchenColor.border,
		// };

		send({
			type: "ADD_KITCHEN",
			payload: {
				// sin id ya que es el backend el que lo envía
				name: `NEW KITCHEN ${kitchens.length + 1}`,
				color: setKitchenColor.bg,
				borderColor: setKitchenColor.border,
			},
		});
		// añadir la nueva cocina
		// setKitchens((prev) => [...prev, newKitchen]);
	};
	const removeKitchen = (id: string) => {
		// devuelve todas las kitchens que no sean del id específico
		const currentKitchens = kitchens.filter((kitchen) => kitchen.id !== id);

		send({
			type: "DELETE_KITCHEN",
			payload: {
				id: id,
				currentKitchens,
			},
		});

		setKitchens(currentKitchens);
	};

	const chartData: ChartData<"bar"> = {
		labels: kitchens.map((kitchen) => kitchen.name),
		datasets: [
			{
				data: kitchens.map((kitchen) => kitchen.votes),
				backgroundColor: kitchens.map((kitchen) => kitchen.color),
				borderColor: kitchens.map((kitchen) => kitchen.borderColor),
				borderWidth: 2,
			},
		],
	};

	return (
		<section className="chart-container">
			<h1>Kitchen's Tier</h1>
			<span>Conexion: {status}</span>

			<section className="chart-wrapper">
				<Bar
					options={chartOptions}
					data={chartData}
				/>
			</section>

			<div className="controls-section">
				<div className="controls-header">
					<h2>Kitchen's Config</h2>
					<button
						className="btn-add"
						onClick={addKitchen}
					>
						Add Kitchen
					</button>
				</div>
				<div className="kitchen-list">
					{kitchens.map((kitchen) => (
						<KitchenItem
							key={kitchen.id}
							kitchen={kitchen}
							onNameChange={(newName) => updateKitchenName(kitchen.id, newName)}
							onVotesChange={updateKitchenVotes}
							onRemove={() => removeKitchen(kitchen.id)}
							canRemove={kitchens.length > 1} // no permitimos borrar todas las cocinas
						/>
					))}
				</div>
			</div>
		</section>
	);
};
