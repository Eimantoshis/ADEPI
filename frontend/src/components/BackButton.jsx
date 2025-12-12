import { useNavigate } from "react-router-dom";

export function BackButton({ onClick, to }) { //kad veiktu button issaugoti orders
    const navigate = useNavigate();

    const handleClick = () => {
            if (onClick) {
                //jeigu komanda, naudoju orders, kad išsaugotų order į database
                onClick();
                return;
            }

            if (to) {
                //orderiuose, kai išsaugai order'į, paspaudus back grąžina į edit page, o ne main
                navigate(to);
                return;
            }

            navigate(-1);
        };

    return (
        <div className="items-center flex justify-between items-center p-4 px-10">
            <button
                onClick={handleClick}
                className="cursor-pointer"
            >
                &lt;Back
            </button>
        </div>
    )
}