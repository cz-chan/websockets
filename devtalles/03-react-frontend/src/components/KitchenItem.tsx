import type { Kitchen } from "../types/home/kitchen.type.ts";

interface Props {
	kitchen: Kitchen;
	onNameChange: (newName: string) => void;
	onVotesChange: (id: string, value: number) => void;
	onRemove: () => void;
	canRemove: boolean;
}

export const KitchenItem = ({
	kitchen,
	onNameChange,
	onVotesChange,
	onRemove,
	canRemove,
}: Props) => {
	return (
		<div className="kitchen-item">
			<div
				className="kitchen-color"
				style={{
					backgroundColor: kitchen.color,
					borderColor: kitchen.borderColor,
					borderWidth: 2,
					borderStyle: "solid",
				}}
			/>

			<input
				type="text"
				className="kitchen-name-input"
				value={kitchen.name}
				onChange={(e) => onNameChange(e.target.value)}
				placeholder="Kitchen's Name"
			/>

			<div className="vote-controls">
				<button
					className="btn-vote"
					onClick={() => onVotesChange(kitchen.id, -1)}
				>
					−
				</button>
				<span className="vote-count">{kitchen.votes}</span>
				<button
					className="btn-vote"
					onClick={() => onVotesChange(kitchen.id, 1)}
				>
					+
				</button>
			</div>

			<button
				className="btn-remove"
				onClick={onRemove}
				disabled={!canRemove}
				title="Delet kitchen"
			>
				✕
			</button>
		</div>
	);
};
