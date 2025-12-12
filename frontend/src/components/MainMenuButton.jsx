export function MainMenuButton({ text, iconImage = null, icon: Icon = null, onClick = () => {} }) {
    return (
        <button
            className="py-16 px-28 w-100 h-65 text-lg font-bold border-4 text-black rounded-none hover:bg-gray-300 flex flex-col items-center justify-center cursor-pointer"
            onClick={onClick}
        >
            <span>{text}</span>
            {Icon && <Icon className="mt-4 h-20 w-20 text-gray-700" />}
            {iconImage && <img className="mt-4 h-20 w-20 mx-auto" src={iconImage} alt="icon" />}
        </button>
    );
};