import { useNavigate } from "react-router-dom";

export function BackButton({ onClick, to }) { //kad veiktu button issaugoti orders
    const navigate = useNavigate();

    const handleClick = () => {
            if (onClick) {
                //button now can have functions, not jsut back, used in orders to save them
                onClick();
                return;
            }

            if (to) {
                //used, if button needs to go to specific page in edge cases, like orders, when saved, -1 goes back to edit screen and not main page
                navigate(to);
                return;
            }

            //no param, then works as go 1 page back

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