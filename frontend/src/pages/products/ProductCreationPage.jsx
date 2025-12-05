import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";

import { BackButton } from "../../components/BackButton";

function ProductsMainPage({ user }) {
    const navigate = useNavigate();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const buttonRef = useRef(null);

    // Toggle the dropdown visibility when the > button is clicked
    const toggleDropdown = (e) => {
        e.stopPropagation(); // Prevent triggering the disable button action
        setIsDropdownOpen(!isDropdownOpen);
    };

    // Handle the "Remove" functionality
    const handleRemove = () => {
        // Remove logic goes here
        setIsDropdownOpen(false);  // Close the dropdown when Remove is clicked
    };

    // Close the dropdown when clicking outside
    useEffect(() => {
            const handleClickOutside = (event) => {
            if (
                dropdownRef.current && !dropdownRef.current.contains(event.target) &&
                buttonRef.current && !buttonRef.current.contains(event.target)
            ) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener("click", handleClickOutside);
        return () => document.removeEventListener("click", handleClickOutside);
    }, []);

    return (
        <div>
            <BackButton />

            <div className="flex justify-between items-center p-4 px-10">
                <div>Product Creation</div>

                <div className="flex space-x-4">
                    {/* <button className="bg-red-600 hover:bg-red-700 active:bg-red-800 text-black font-semibold px-6 py-2 rounded-lg transition border-2 border-black">
                        Disable &gt;
                    </button> */}

                    {/* Disable Button */}
                    <div className="relative inline-block text-left">
                        <button
                            ref={buttonRef}
                            className="bg-red-600 hover:bg-red-700 active:bg-red-800 text-black font-semibold px-6 py-2 rounded-lg transition border-2 border-black flex items-center"
                        >
                            Disable{" "}
                            <span
                                className="ml-8 cursor-pointer"
                                onClick={toggleDropdown}
                            >
                                &gt;
                            </span>
                        </button>   

                        {isDropdownOpen && (
                            <div
                                ref={dropdownRef}
                                className="absolute right-0 mt-2 w-48 bg-white border-2 border-black rounded-lg shadow-lg"
                            >
                                <button
                                    onClick={handleRemove}
                                    className="w-full text-red-600 font-semibold px-4 py-2 text-left bg-white rounded-lg hover:bg-gray-100 transition"
                                >
                                    Remove
                                </button>
                            </div>
                        )}
                    </div>


                    <button className="bg-green-600 hover:bg-green-700 active:bg-green-800 text-black font-semibold px-6 py-2 rounded-lg transition border-2 border-black cursor-pointer">
                        Save
                    </button>
                </div>
            </div>

            <div className="flex space-x-2 w-full px-10 mb-5">
                <input
                    type="text"
                    className="w-4/5 px-3 py-2 border-2 border-black rounded-none"
                    placeholder="Name*"
                />
                
                <input
                    type="text"
                    className="w-1/10 px-3 py-2 border-2 border-black rounded-none"
                    placeholder="Price*"
                />
                
                <select className="w-1/10 px-3 py-2 border-2 border-black rounded-none">
                    <option value="" disabled selected hidden>
                        Tax Group*
                    </option>
                    <option>Tax Group 1 - 20%</option>
                    <option>Tax Group 2 - 21%</option>
                </select>
            </div>

            <div className="flex space-x-2 w-full px-10 mb-5">
                <input
                    type="text"
                    placeholder="Description"
                    className="w-full px-3 py-10 border-2 border-black rounded-none"
                />
            </div>



            <div className="w-full relative mb-5">
            {/* Outer Block: No background but with padding */}
                <div className="px-10">
                    {/* Inner Container with Gray Background */}
                    <div className="bg-gray-300 p-6 relative rounded-none">
                    
                        {/* Top-right red X */}
                        <button className="absolute -top-1 right-2 text-red-600 font-bold text-5xl hover:text-red-700">
                            &times;
                        </button>

                        <div className="mb-4">
                            <p className="font-semibold text-black">Variation Group 1:</p>
                        </div>

                        {/* Input Fields */}
                        <div className="flex flex-col space-y-3 mb-4">
                            <div className="flex items-center space-x-2 w-full mb-4">
                            
                                <input
                                    type="text"
                                    placeholder="Variation1*"
                                    className="flex-1 px-3 py-2 bg-white text-black border-2 border-black rounded-none focus:outline-none"
                                />

                                <input
                                    type="text"
                                    placeholder="Price Modifier*"
                                    className="w-1/5 px-3 py-2 bg-white text-black border-2 border-black rounded-none focus:outline-none"
                                />

                                {/* X button after second input */}
                                <button className="text-red-600 font-bold text-5xl hover:text-red-700 align-middle -mt-3">
                                    &times;
                                </button>
                            </div>
                        </div>

                        <button className="w-full bg-gray-200 hover:bg-gray-400 text-gray-800 font-semibold px-4 py-3 rounded transition border-2 shadow-md">
                            + Add Variation
                        </button>
                    </div>
                </div>
            </div>

            <div className="w-full px-10">
                <button className="w-full border-2 border-black bg-orange-100 text-black font-semibold px-4 py-3 rounded-md hover:bg-orange-200 transition duration-300">
                    + Add Variation Group
                </button>
            </div>
            
        </div>
    )
}

export default ProductsMainPage;