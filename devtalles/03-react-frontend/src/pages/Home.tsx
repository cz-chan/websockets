import { use, useState } from "react";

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
import { WebsocketContext } from "../context/WSContext.tsx";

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

// const chartData: ChartData<"bar"> = {
// 	labels: KITCHENS.map((kitchen) => kitchen.name),
// 	datasets: [
// 		{
// 			data: KITCHENS.map((kitchen) => kitchen.votes),
// 			backgroundColor: KITCHEN_COLORS.map((color) => color.bg),
// 			borderColor: KITCHEN_COLORS.map((color) => color.border),
// 			borderWidth: 2,
// 		},
// 	],
// };

// const config = {
// 	type: "bar",
// 	data: chartData,
// 	options: chartOptions,
// };

const initialKitchens: Kitchen[] = KITCHENS.map((kitchen, index) => ({
	...kitchen,
	borderColor: KITCHEN_COLORS[index].border,
	color: KITCHEN_COLORS[index].bg,
}));

export const Home = () => {
	// conectamos el contexto del socket a react
	const { status } = use(WebsocketContext);

	// creación de los componentes
	const [kitchens, setKitchens] = useState<Kitchen[]>(initialKitchens);

	const updateKitchenName = (id: string, newName: string) => {
		// console.log({ id, newName });

		// si la kitchen tiene el mismo id, cambia el nombre sino, lo dejas tal cual
		setKitchens((previous) =>
			previous.map((kitchen) =>
				kitchen.id === id ? { ...kitchen, name: newName } : kitchen,
			),
		);
	};
	const updateKitchenVotes = (id: string, value: number) => {
		console.log({ id, value });

		setKitchens((previous) =>
			previous.map((kitchen) =>
				kitchen.id === id
					? { ...kitchen, votes: Math.max(0, kitchen.votes + value) }
					: kitchen,
			),
		);
	};
	const addKitchen = () => {
		const setKitchenColor =
			KITCHEN_COLORS[kitchens.length % KITCHEN_COLORS.length];

		const newKitchen: Kitchen = {
			id: `${kitchens.length + 1}`,
			name: `new kitchen`,
			votes: 0,
			color: setKitchenColor.bg,
			borderColor: setKitchenColor.border,
		};

		// añadir la nueva cocina
		setKitchens((prev) => [...prev, newKitchen]);
	};
	const removeKitchen = (id: string) => {
		// devuelve todas las kitchens que no sean del id específico
		const currentKitchens = kitchens.filter((kitchen) => kitchen.id !== id);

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
