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
} from "chart.js";

import { KitchenItem } from "../components/KitchenItem.tsx";
import { useKitchens } from "../hooks/useKitchens.ts";

ChartJS.register(
	CategoryScale,
	LinearScale,
	BarElement,
	Title,
	Tooltip,
	Legend,
);

// const KITCHEN_COLORS = [
// 	{ bg: "rgba(220, 53, 69, 0.2)", border: "rgb(220, 53, 69)" },
// 	{ bg: "rgba(0, 123, 255, 0.2)", border: "rgb(0, 123, 255)" },
// 	{ bg: "rgba(40, 167, 69, 0.2)", border: "rgb(40, 167, 69)" },
// 	{ bg: "rgba(255, 193, 7, 0.2)", border: "rgb(255, 193, 7)" },
// 	{ bg: "rgba(255, 152, 0, 0.2)", border: "rgb(255, 152, 0)" },
// 	{ bg: "rgba(153, 102, 255, 0.2)", border: "rgb(153, 102, 255)" },
// 	{ bg: "rgba(75, 192, 192, 0.2)", border: "rgb(75, 192, 192)" },
// 	{ bg: "rgba(255, 99, 132, 0.2)", border: "rgb(255, 99, 132)" },
// ];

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
	// así es donde estaba el useKitchen antes de hacer el refactor

	const {
		addKitchen,
		kitchens,
		chartData,
		removeKitchen,
		status,
		updateKitchenName,
		updateKitchenVotes,
	} = useKitchens();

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
