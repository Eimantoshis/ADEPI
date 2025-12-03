export function MainMenuButton ({ text, iconImage = null, onClick = () => {} }) {
    return (
        // <button
        //     className="py-20 px-36 text-lg font-bold bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        //     onClick={onClick}>
        //         <span>{text}</span>
        //         {iconImage && <img className="mt-2 h-20 w-20 mx-auto" src={iconImage}/>}
        // </button>
        <button
            className="py-16 px-28 w-100 h-65 text-lg font-bold border-4 text-black rounded-none hover:bg-gray-300 flex flex-col items-center justify-center cursor-pointer"
            onClick={onClick}
        >
            <span>{text}</span>
            {iconImage && <img className="mt-4 h-20 w-20 mx-auto" src={iconImage} alt="icon" />}
        </button>

    );
};